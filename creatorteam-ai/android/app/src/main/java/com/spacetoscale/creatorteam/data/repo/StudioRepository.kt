package com.spacetoscale.creatorteam.data.repo

import com.spacetoscale.creatorteam.data.db.AppDatabase
import com.spacetoscale.creatorteam.data.db.DocumentEntity
import com.spacetoscale.creatorteam.data.db.MessageEntity
import com.spacetoscale.creatorteam.data.db.ProductionEntity
import com.spacetoscale.creatorteam.data.db.ProjectEntity
import com.spacetoscale.creatorteam.data.db.SceneEntity
import com.spacetoscale.creatorteam.data.db.SectionEntity
import com.spacetoscale.creatorteam.domain.Agent
import com.spacetoscale.creatorteam.domain.Checklists
import com.spacetoscale.creatorteam.domain.DocKind
import com.spacetoscale.creatorteam.domain.MessageKind
import com.spacetoscale.creatorteam.domain.ProductionBrief
import com.spacetoscale.creatorteam.domain.ProjectStatus
import com.spacetoscale.creatorteam.domain.Prompts
import com.spacetoscale.creatorteam.domain.ReviewState
import com.spacetoscale.creatorteam.domain.StudioSection
import com.spacetoscale.creatorteam.domain.TextTools

class StoryboardParseException(message: String) : Exception(message)

/** The video production studio: briefs, AI-written sections, storyboards and checklists. */
class StudioRepository(
    private val db: AppDatabase,
    private val ai: AiService,
    private val collab: CollabRepository,
) {
    private val studio = db.studio()

    fun observeProductions() = studio.observeAll()
    fun observeProduction(id: Long) = studio.observe(id)
    fun observeForProject(projectId: Long) = studio.observeForProject(projectId)
    fun observeSections(productionId: Long) = studio.observeSections(productionId)
    fun observeScenes(productionId: Long) = studio.observeScenes(productionId)
    fun observeChecklist(productionId: Long) = db.checklists().observe(Checklists.PRODUCTION, productionId)

    /** Creates a production (and its project, if needed) with a ready-made checklist. */
    suspend fun create(projectId: Long?, title: String, p: ProductionEntity): Long {
        val pid = projectId ?: db.projects().insert(
            ProjectEntity(title = title, status = ProjectStatus.PLANNING, style = p.style, length = p.length, description = p.topic),
        )
        studio.forProject(pid)?.let { return it.id }
        val id = studio.insert(p.copy(projectId = pid))
        db.checklists().insertAll(Checklists.production(id, p.length))
        return id
    }

    suspend fun update(p: ProductionEntity) {
        studio.update(p.copy(updatedAt = System.currentTimeMillis()))
        db.projects().get(p.projectId)?.let { db.projects().update(it.copy(style = p.style, length = p.length, updatedAt = System.currentTimeMillis())) }
    }

    suspend fun brief(p: ProductionEntity): ProductionBrief {
        val project = db.projects().get(p.projectId)
        return ProductionBrief(project?.title ?: "Untitled", p.format, p.topic, p.style, p.length, p.audience, p.tone, p.keyPoints)
    }

    suspend fun saveSection(productionId: Long, section: StudioSection, content: String, author: Agent = Agent.OWNER, review: ReviewState = ReviewState.NONE) {
        val existing = studio.section(productionId, section)
        studio.upsertSection(
            (existing ?: SectionEntity(productionId = productionId, section = section))
                .copy(content = content, author = author, review = review, updatedAt = System.currentTimeMillis()),
        )
        touch(productionId)
    }

    suspend fun setSectionReview(productionId: Long, section: StudioSection, review: ReviewState) {
        studio.section(productionId, section)?.let { studio.upsertSection(it.copy(review = review)) }
    }

    private suspend fun touch(productionId: Long) {
        studio.get(productionId)?.let { studio.update(it.copy(updatedAt = System.currentTimeMillis())) }
    }

    private suspend fun existingSections(productionId: Long): Map<StudioSection, String> =
        StudioSection.entries.associateWith { studio.section(productionId, it)?.content.orEmpty() }

    private suspend fun log(production: ProductionEntity, author: Agent, text: String, kind: MessageKind = MessageKind.CHAT) {
        val project = db.projects().get(production.projectId) ?: return
        val threadId = collab.projectThread(project.id, project.title)
        db.threads().insertMessage(MessageEntity(threadId = threadId, author = author, content = text, kind = kind,
            review = if (author.isAi) ReviewState.PENDING else ReviewState.NONE))
        db.threads().touch(threadId)
    }

    /** Has ChatGPT or Claude write one section; the draft waits for approval. */
    suspend fun generateSection(productionId: Long, section: StudioSection, agent: Agent): String {
        val p = studio.get(productionId) ?: error("Production not found")
        val brief = Prompts.productionBrief(brief(p))
        val scenes = TextTools.scenesAsText(studio.scenes(productionId))
        val reply = ai.single(agent, Prompts.sectionRequest(section, brief, existingSections(productionId), scenes), long = section == StudioSection.SCRIPT)
        saveSection(productionId, section, reply.text, agent, ReviewState.PENDING)
        log(p, Agent.SYSTEM, "${agent.label} wrote the ${section.label.lowercase()} draft.", MessageKind.NOTE)
        return reply.text
    }

    /** Asks one AI to review a section; the review is saved in the project's team conversation. */
    suspend fun reviewSection(productionId: Long, section: StudioSection, reviewer: Agent): String {
        val p = studio.get(productionId) ?: error("Production not found")
        val current = studio.section(productionId, section) ?: error("Write the ${section.label.lowercase()} first.")
        if (current.content.isBlank()) error("Write the ${section.label.lowercase()} first.")
        val authorLabel = if (current.author == Agent.OWNER) "the Owner" else current.author.label
        val reply = ai.single(reviewer, "Production brief:\n${Prompts.productionBrief(brief(p))}\n\n" + Prompts.reviewRequest("$authorLabel (${section.label})", current.content))
        log(p, reviewer, "Review of the ${section.label.lowercase()}:\n\n${reply.text}", MessageKind.REVIEW)
        return reply.text
    }

    /** Has an AI revise a section using a review. The revised text replaces the section once the Owner accepts it. */
    suspend fun reviseSection(productionId: Long, section: StudioSection, reviser: Agent, feedback: String, feedbackAuthor: Agent): String {
        val current = studio.section(productionId, section) ?: error("Nothing to revise yet.")
        val reply = ai.single(reviser, Prompts.improveRequest(current.content, feedback, feedbackAuthor.label), long = section == StudioSection.SCRIPT)
        return reply.text
    }

    suspend fun generateStoryboard(productionId: Long, agent: Agent): List<SceneEntity> {
        val p = studio.get(productionId) ?: error("Production not found")
        val script = studio.section(productionId, StudioSection.SCRIPT)?.content.orEmpty()
        val reply = ai.single(agent, Prompts.storyboardRequest(Prompts.productionBrief(brief(p)), script, p.length.sceneCount, p.length.targetSeconds), long = true)
        val scenes = TextTools.parseScenes(reply.text, productionId)
        if (scenes == null) {
            db.documents().insert(DocumentEntity(projectId = p.projectId, kind = DocKind.STORYBOARD, title = "Storyboard draft (unparsed)", body = reply.text, author = agent))
            throw StoryboardParseException("${agent.label}'s storyboard wasn't in the expected format, so it was saved to the project's documents instead. Try again or add scenes by hand.")
        }
        studio.replaceScenes(productionId, scenes)
        touch(productionId)
        log(p, Agent.SYSTEM, "${agent.label} created a ${scenes.size}-scene storyboard.", MessageKind.NOTE)
        return scenes
    }

    suspend fun saveScene(s: SceneEntity) {
        if (s.id == 0L) studio.insertScene(s) else studio.updateScene(s)
        touch(s.productionId)
    }

    suspend fun addScene(productionId: Long) {
        val next = studio.scenes(productionId).size
        studio.insertScene(SceneEntity(productionId = productionId, orderIndex = next, title = "Scene ${next + 1}"))
    }

    suspend fun deleteScene(s: SceneEntity) {
        studio.deleteScene(s)
        studio.updateScenes(studio.scenes(s.productionId).mapIndexed { i, sc -> sc.copy(orderIndex = i) })
    }

    suspend fun moveScene(s: SceneEntity, delta: Int) {
        val list = studio.scenes(s.productionId).toMutableList()
        val i = list.indexOfFirst { it.id == s.id }
        val j = (i + delta).coerceIn(0, list.lastIndex)
        if (i < 0 || i == j) return
        val item = list.removeAt(i)
        list.add(j, item)
        studio.updateScenes(list.mapIndexed { idx, sc -> sc.copy(orderIndex = idx) })
    }

    /** Copies narration from the storyboard into the narration section. */
    suspend fun narrationFromScenes(productionId: Long): String {
        val text = studio.scenes(productionId).map { it.narration.trim() }.filter { it.isNotEmpty() }.joinToString("\n\n")
        if (text.isNotBlank()) saveSection(productionId, StudioSection.NARRATION, text)
        return text
    }

    /** Saves a section or the storyboard as a document in the project. */
    suspend fun saveToDocuments(productionId: Long, section: StudioSection?): Long {
        val p = studio.get(productionId) ?: error("Production not found")
        val project = db.projects().get(p.projectId)
        return if (section == null) {
            val text = TextTools.scenesAsText(studio.scenes(productionId))
            db.documents().insert(DocumentEntity(projectId = p.projectId, kind = DocKind.STORYBOARD, title = "Storyboard — ${project?.title ?: ""}", body = text))
        } else {
            val s = studio.section(productionId, section) ?: error("Nothing to save yet.")
            val kind = when (section) {
                StudioSection.SCRIPT -> DocKind.SCRIPT
                StudioSection.NARRATION -> DocKind.NARRATION
                StudioSection.DESCRIPTION -> DocKind.DESCRIPTION
                else -> DocKind.OTHER
            }
            db.documents().insert(DocumentEntity(projectId = p.projectId, kind = kind, title = "${section.label} — ${project?.title ?: ""}", body = s.content, author = s.author, review = s.review))
        }
    }

    suspend fun toggleChecklist(item: com.spacetoscale.creatorteam.data.db.ChecklistItemEntity) = db.checklists().update(item.copy(done = !item.done))
}
