package com.spacetoscale.creatorteam.data.repo

import com.spacetoscale.creatorteam.data.db.AppDatabase
import com.spacetoscale.creatorteam.data.db.DocumentEntity
import com.spacetoscale.creatorteam.data.db.MessageEntity
import com.spacetoscale.creatorteam.data.db.ThreadEntity
import com.spacetoscale.creatorteam.data.remote.ChatMessageDto
import com.spacetoscale.creatorteam.data.remote.userMessage
import com.spacetoscale.creatorteam.domain.Agent
import com.spacetoscale.creatorteam.domain.DocKind
import com.spacetoscale.creatorteam.domain.MessageKind
import com.spacetoscale.creatorteam.domain.Prompts
import com.spacetoscale.creatorteam.domain.ReviewState
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import java.util.UUID

/**
 * The AI collaboration centre: conversations where the Owner, ChatGPT and
 * Claude work together. Every message, review and decision is saved.
 */
class CollabRepository(private val db: AppDatabase, private val ai: AiService) {
    private val threads = db.threads()

    fun observeThreads() = threads.observeAll()
    fun observeThreadsForProject(projectId: Long) = threads.observeForProject(projectId)
    fun observeThread(id: Long) = threads.observe(id)
    fun observeMessages(threadId: Long) = threads.observeMessages(threadId)
    fun observePendingCount() = threads.observePendingReviews()

    suspend fun createThread(title: String, projectId: Long?): Long =
        threads.insert(ThreadEntity(title = title.ifBlank { "New conversation" }, projectId = projectId))

    suspend fun renameThread(thread: ThreadEntity, title: String, projectId: Long?) =
        threads.update(thread.copy(title = title, projectId = projectId, updatedAt = System.currentTimeMillis()))

    suspend fun deleteThread(thread: ThreadEntity) = threads.delete(thread)

    /** Finds or creates the conversation that logs studio work for a project. */
    suspend fun projectThread(projectId: Long, projectTitle: String): Long {
        val existing = threads.all().firstOrNull { it.projectId == projectId && it.title.startsWith("Studio") }
        return existing?.id ?: createThread("Studio — $projectTitle", projectId)
    }

    /** Builds the conversation as one AI should see it: its own turns as assistant, everyone else's as labelled user turns. */
    fun contextFor(agent: Agent, history: List<MessageEntity>, maxChars: Int = 60_000): MutableList<ChatMessageDto> {
        val usable = history.filter { it.kind != MessageKind.ERROR && it.content.isNotBlank() }
        val picked = ArrayDeque<ChatMessageDto>()
        var chars = 0
        for (m in usable.asReversed()) {
            val dto = when {
                m.author == agent -> ChatMessageDto("assistant", m.content)
                m.author == Agent.OWNER -> ChatMessageDto("user", "[Owner]: ${m.content}")
                m.author == Agent.SYSTEM -> ChatMessageDto("user", "[Decision log] ${m.content}")
                else -> ChatMessageDto("user", "[${m.author.label}]: ${m.content}")
            }
            if (chars + dto.content.length > maxChars && picked.isNotEmpty()) break
            chars += dto.content.length
            picked.addFirst(dto)
        }
        // Merge neighbours from the same side and make sure the first turn is the user's.
        val merged = mutableListOf<ChatMessageDto>()
        for (m in picked) {
            val last = merged.lastOrNull()
            if (last != null && last.role == m.role) merged[merged.lastIndex] = last.copy(content = last.content + "\n\n" + m.content)
            else merged += m
        }
        if (merged.firstOrNull()?.role == "assistant") merged.add(0, ChatMessageDto("user", "[Owner]: (continuing our conversation)"))
        return merged
    }

    private suspend fun askInto(
        threadId: Long,
        agent: Agent,
        request: String,
        kind: MessageKind,
        replyTo: Long?,
        group: String?,
        includeRequestInHistory: Boolean,
    ): Result<Long> {
        val history = threads.messages(threadId)
        val context = contextFor(agent, history)
        if (!includeRequestInHistory || context.lastOrNull()?.role != "user") {
            context += ChatMessageDto("user", request)
        }
        return try {
            val reply = ai.ask(agent, context)
            val id = threads.insertMessage(
                MessageEntity(
                    threadId = threadId, author = agent, content = reply.text, kind = kind, replyToId = replyTo,
                    compareGroup = group, review = ReviewState.PENDING, model = reply.model,
                    inputTokens = reply.inputTokens, outputTokens = reply.outputTokens,
                ),
            )
            threads.touch(threadId)
            Result.success(id)
        } catch (e: Exception) {
            threads.insertMessage(
                MessageEntity(threadId = threadId, author = agent, content = "${agent.label} couldn't reply: ${e.userMessage}", kind = MessageKind.ERROR, replyToId = replyTo),
            )
            Result.failure(e)
        }
    }

    /** The Owner sends a message to ChatGPT, Claude or both. Both answers are grouped for comparison. */
    suspend fun send(threadId: Long, text: String, targets: Set<Agent>): List<Result<Long>> {
        val ownerId = threads.insertMessage(MessageEntity(threadId = threadId, author = Agent.OWNER, content = text.trim()))
        threads.touch(threadId)
        val group = if (targets.size > 1) UUID.randomUUID().toString() else null
        return coroutineScope {
            targets.filter { it.isAi }.map { agent ->
                async { askInto(threadId, agent, text, MessageKind.CHAT, ownerId, group, includeRequestInHistory = true) }
            }.map { it.await() }
        }
    }

    /** Re-asks an AI after an error, using the conversation so far. */
    suspend fun retry(errorMessage: MessageEntity): Result<Long> {
        threads.deleteMessage(errorMessage)
        val history = threads.messages(errorMessage.threadId)
        val lastOwner = history.lastOrNull { it.author == Agent.OWNER }?.content ?: "Please continue."
        return askInto(errorMessage.threadId, errorMessage.author, lastOwner, MessageKind.CHAT, errorMessage.replyToId, null, includeRequestInHistory = true)
    }

    /** Ask one AI to review another message (usually the other AI's draft). */
    suspend fun review(message: MessageEntity, reviewer: Agent): Result<Long> {
        threads.insertMessage(
            MessageEntity(threadId = message.threadId, author = Agent.SYSTEM, kind = MessageKind.NOTE,
                content = "You asked ${reviewer.label} to review ${if (message.author == Agent.OWNER) "your" else message.author.label + "'s"} message."),
        )
        val request = Prompts.reviewRequest(if (message.author == Agent.OWNER) "the Owner" else message.author.label, message.content)
        return askInto(message.threadId, reviewer, request, MessageKind.REVIEW, message.id, null, includeRequestInHistory = false)
    }

    /**
     * Ask an AI to improve a message. If it's improving its own draft and
     * there is a review of it, the review is used as the feedback.
     */
    suspend fun improve(message: MessageEntity, improver: Agent): Result<Long> {
        val history = threads.messages(message.threadId)
        val request = if (message.author == improver) {
            val review = history.lastOrNull { it.replyToId == message.id && it.kind == MessageKind.REVIEW }
            if (review != null) Prompts.improveRequest(message.content, review.content, review.author.label)
            else "Improve your draft above. Make it stronger, clearer and more engaging, and return the complete improved version."
        } else if (message.kind == MessageKind.REVIEW && message.replyToId != null) {
            // Improving the draft that this review was about, using the review.
            val original = history.firstOrNull { it.id == message.replyToId }
            if (original != null) Prompts.improveRequest(original.content, message.content, message.author.label)
            else Prompts.improveOtherRequest(message.author.label, message.content)
        } else {
            Prompts.improveOtherRequest(if (message.author == Agent.OWNER) "the Owner" else message.author.label, message.content)
        }
        threads.insertMessage(
            MessageEntity(threadId = message.threadId, author = Agent.SYSTEM, kind = MessageKind.NOTE,
                content = "You asked ${improver.label} to improve ${if (message.author == Agent.OWNER) "your" else message.author.label + "'s"} ${if (message.kind == MessageKind.REVIEW) "draft using this review" else "message"}."),
        )
        return askInto(message.threadId, improver, request, MessageKind.IMPROVEMENT, message.id, null, includeRequestInHistory = false)
    }

    /** Approve or reject a suggestion; the decision is logged so both AIs see it. */
    suspend fun decide(message: MessageEntity, approved: Boolean, reason: String = "") {
        threads.updateMessage(message.copy(review = if (approved) ReviewState.APPROVED else ReviewState.REJECTED))
        val summary = message.content.lineSequence().map { it.trim().trimStart('#', ' ') }.firstOrNull { it.isNotBlank() }?.take(120) ?: ""
        threads.insertMessage(
            MessageEntity(
                threadId = message.threadId, author = Agent.SYSTEM, kind = MessageKind.DECISION,
                content = "Owner ${if (approved) "APPROVED" else "REJECTED"} ${message.author.label}'s ${kindLabel(message.kind)}: \"$summary\"" +
                    if (reason.isNotBlank()) ". Reason: $reason" else "",
            ),
        )
        threads.touch(message.threadId)
    }

    suspend fun undoDecision(message: MessageEntity) = threads.updateMessage(message.copy(review = ReviewState.PENDING))

    suspend fun addNote(threadId: Long, text: String) {
        threads.insertMessage(MessageEntity(threadId = threadId, author = Agent.SYSTEM, kind = MessageKind.NOTE, content = text))
    }

    suspend fun deleteMessage(message: MessageEntity) = threads.deleteMessage(message)

    suspend fun saveAsDocument(message: MessageEntity, projectId: Long?, kind: DocKind, title: String): Long =
        db.documents().insert(
            DocumentEntity(projectId = projectId, kind = kind, title = title, body = message.content, author = message.author,
                review = if (message.review == ReviewState.APPROVED) ReviewState.APPROVED else ReviewState.NONE),
        )

    /** Starts a conversation seeded with a piece of content (for example a task result) so the team can discuss it. */
    suspend fun startDiscussion(title: String, projectId: Long?, author: Agent, content: String): Long {
        val id = createThread(title, projectId)
        threads.insertMessage(MessageEntity(threadId = id, author = author, content = content, review = if (author.isAi) ReviewState.PENDING else ReviewState.NONE))
        return id
    }

    private fun kindLabel(kind: MessageKind) = when (kind) {
        MessageKind.REVIEW -> "review"
        MessageKind.IMPROVEMENT -> "improved version"
        else -> "suggestion"
    }
}
