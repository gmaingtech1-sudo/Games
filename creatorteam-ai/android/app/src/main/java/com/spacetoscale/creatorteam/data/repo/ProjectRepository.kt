package com.spacetoscale.creatorteam.data.repo

import com.spacetoscale.creatorteam.data.db.AppDatabase
import com.spacetoscale.creatorteam.data.db.DocumentEntity
import com.spacetoscale.creatorteam.data.db.IdeaEntity
import com.spacetoscale.creatorteam.data.db.NoteEntity
import com.spacetoscale.creatorteam.data.db.ProjectEntity
import com.spacetoscale.creatorteam.data.db.TaskEntity
import com.spacetoscale.creatorteam.data.settings.SettingsStore
import com.spacetoscale.creatorteam.domain.Agent
import com.spacetoscale.creatorteam.domain.Assignee
import com.spacetoscale.creatorteam.domain.Checklists
import com.spacetoscale.creatorteam.domain.DocKind
import com.spacetoscale.creatorteam.domain.IdeaStatus
import com.spacetoscale.creatorteam.domain.Prompts
import com.spacetoscale.creatorteam.domain.ReviewState
import com.spacetoscale.creatorteam.domain.StudioSection
import com.spacetoscale.creatorteam.domain.TaskStatus
import com.spacetoscale.creatorteam.domain.TextTools

class ProjectRepository(
    private val db: AppDatabase,
    private val ai: AiService,
    private val settings: SettingsStore,
) {
    fun observeProjects() = db.projects().observeAll()
    fun observeProjectsWithProgress() = db.projects().observeWithProgress()
    fun observeProject(id: Long) = db.projects().observe(id)
    fun observeTasks(projectId: Long) = db.tasks().observeForProject(projectId)
    fun observeOpenTasks() = db.tasks().observeOpen()
    fun observeTask(id: Long) = db.tasks().observe(id)
    fun observeNotes(projectId: Long) = db.notes().observeForProject(projectId)
    fun observeDocuments(projectId: Long) = db.documents().observeForProject(projectId)
    fun observeAllDocuments() = db.documents().observeAll()
    fun observeDocument(id: Long) = db.documents().observe(id)
    fun observeIdeas() = db.ideas().observeActive()
    fun observeUploadChecklist(projectId: Long) = db.checklists().observe(Checklists.UPLOAD, projectId)

    suspend fun project(id: Long) = db.projects().get(id)

    suspend fun createProject(p: ProjectEntity): Long = db.projects().insert(p)
    suspend fun updateProject(p: ProjectEntity) = db.projects().update(p.copy(updatedAt = System.currentTimeMillis()))
    suspend fun deleteProject(p: ProjectEntity) = db.projects().delete(p)

    suspend fun saveTask(t: TaskEntity): Long {
        val done = t.status == TaskStatus.DONE
        val fixed = t.copy(completedAt = if (done) t.completedAt ?: System.currentTimeMillis() else null)
        return if (t.id == 0L) db.tasks().insert(fixed) else { db.tasks().update(fixed); t.id }
    }
    suspend fun setTaskDone(t: TaskEntity, done: Boolean) =
        saveTask(t.copy(status = if (done) TaskStatus.DONE else TaskStatus.TODO))
    suspend fun deleteTask(t: TaskEntity) = db.tasks().delete(t)

    /** Hands a task to ChatGPT or Claude. The result waits for the Owner's approval. */
    suspend fun runTask(task: TaskEntity): TaskEntity {
        val agent = task.assignee.agent
        require(agent.isAi) { "Assign the task to ChatGPT or Claude first." }
        val context = task.projectId?.let { projectContext(it) }.orEmpty()
        val reply = ai.single(agent, Prompts.taskRequest(task.title, task.notes, context))
        val updated = task.copy(aiResult = reply.text, aiReview = ReviewState.PENDING, status = TaskStatus.IN_PROGRESS)
        db.tasks().update(updated)
        return updated
    }

    suspend fun approveTaskResult(task: TaskEntity) {
        val result = task.aiResult ?: return
        db.tasks().update(task.copy(aiReview = ReviewState.APPROVED, status = TaskStatus.DONE, completedAt = System.currentTimeMillis()))
        db.documents().insert(
            DocumentEntity(projectId = task.projectId, kind = DocKind.AI_OUTPUT, title = task.title, body = result,
                author = task.assignee.agent, review = ReviewState.APPROVED),
        )
    }

    suspend fun rejectTaskResult(task: TaskEntity, feedback: String) {
        val notes = if (feedback.isBlank()) task.notes else (task.notes + "\n\nFeedback on the last attempt: " + feedback).trim()
        db.tasks().update(task.copy(aiReview = ReviewState.REJECTED, status = TaskStatus.TODO, notes = notes))
    }

    suspend fun reassignTask(task: TaskEntity, to: Assignee) = db.tasks().update(task.copy(assignee = to))

    private suspend fun projectContext(projectId: Long): String {
        val p = db.projects().get(projectId) ?: return ""
        val production = db.studio().forProject(projectId)
        return buildString {
            appendLine("Project: ${p.title}")
            if (p.description.isNotBlank()) appendLine("Description: ${p.description}")
            appendLine("Status: ${p.status.label}; style ${p.style.label}; length ${p.length.label}")
            if (production != null) {
                if (production.topic.isNotBlank()) appendLine("Topic: ${production.topic}")
                if (production.keyPoints.isNotBlank()) appendLine("Key points: ${production.keyPoints}")
                db.studio().section(production.id, StudioSection.SCRIPT)?.content?.takeIf { it.isNotBlank() }?.let {
                    appendLine("Current script (excerpt):\n${it.take(8000)}")
                }
            }
        }.trim()
    }

    suspend fun saveNote(n: NoteEntity): Long =
        if (n.id == 0L) db.notes().insert(n) else { db.notes().update(n.copy(updatedAt = System.currentTimeMillis())); n.id }
    suspend fun deleteNote(n: NoteEntity) = db.notes().delete(n)

    suspend fun saveDocument(d: DocumentEntity): Long =
        if (d.id == 0L) db.documents().insert(d) else { db.documents().update(d.copy(updatedAt = System.currentTimeMillis())); d.id }
    suspend fun deleteDocument(d: DocumentEntity) = db.documents().delete(d)

    // ---- Ideas ------------------------------------------------------------

    suspend fun saveIdea(i: IdeaEntity) = if (i.id == 0L) db.ideas().insert(i) else { db.ideas().update(i); i.id }
    suspend fun setIdeaStatus(i: IdeaEntity, status: IdeaStatus) = db.ideas().update(i.copy(status = status))
    suspend fun deleteIdea(i: IdeaEntity) = db.ideas().delete(i)

    /** Asks an AI for new ideas, using the channel's best videos and existing projects as context. */
    suspend fun generateIdeas(agent: Agent, extra: String): Int {
        val s = settings.current()
        val projects = db.projects().all().map { it.title }
        val metrics = db.metrics().all()
        val top = metrics.sortedByDescending { it.views }.take(8).map { "${it.title} (${it.views} views)" }
        val reply = ai.single(agent, Prompts.ideasRequest(s, projects.take(30), top, extra))
        val ideas = TextTools.parseIdeas(reply.text)
        if (ideas.isEmpty()) throw IllegalStateException("${agent.label} didn't return any ideas I could read. Try again.")
        db.ideas().insertMany(ideas.map { IdeaEntity(title = it.title, hook = it.hook, description = it.why, source = agent) })
        return ideas.size
    }

    /** Turns an idea into a project and marks the idea as used. */
    suspend fun ideaToProject(i: IdeaEntity): Long {
        val id = db.projects().insert(ProjectEntity(title = i.title, description = listOf(i.hook, i.description).filter { it.isNotBlank() }.joinToString("\n\n")))
        db.ideas().update(i.copy(status = IdeaStatus.USED))
        return id
    }

    // ---- Upload checklist ------------------------------------------------

    suspend fun ensureUploadChecklist(projectId: Long) {
        if (db.checklists().count(Checklists.UPLOAD, projectId) == 0) db.checklists().insertAll(Checklists.upload(projectId))
    }
    suspend fun toggleChecklistItem(item: com.spacetoscale.creatorteam.data.db.ChecklistItemEntity) = db.checklists().update(item.copy(done = !item.done))
    suspend fun addChecklistItem(type: String, ownerId: Long, category: String, text: String, order: Int) =
        db.checklists().insert(com.spacetoscale.creatorteam.data.db.ChecklistItemEntity(ownerType = type, ownerId = ownerId, orderIndex = order, category = category, text = text))
    suspend fun deleteChecklistItem(item: com.spacetoscale.creatorteam.data.db.ChecklistItemEntity) = db.checklists().delete(item)
    suspend fun resetChecklist(type: String, ownerId: Long) = db.checklists().reset(type, ownerId)
}
