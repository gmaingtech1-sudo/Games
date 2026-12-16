package com.spacetoscale.creatorteam.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Forum
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.filled.PushPin
import androidx.compose.material.icons.outlined.Article
import androidx.compose.material.icons.outlined.Folder
import androidx.compose.material.icons.outlined.Lightbulb
import androidx.compose.material.icons.outlined.Movie
import androidx.compose.material.icons.outlined.StickyNote2
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.PrimaryScrollableTabRow
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.spacetoscale.creatorteam.data.db.ChecklistItemEntity
import com.spacetoscale.creatorteam.data.db.DocumentEntity
import com.spacetoscale.creatorteam.data.db.IdeaEntity
import com.spacetoscale.creatorteam.data.db.NoteEntity
import com.spacetoscale.creatorteam.data.db.ProductionEntity
import com.spacetoscale.creatorteam.data.db.ProjectEntity
import com.spacetoscale.creatorteam.data.db.TaskEntity
import com.spacetoscale.creatorteam.domain.Agent
import com.spacetoscale.creatorteam.domain.Assignee
import com.spacetoscale.creatorteam.domain.Checklists
import com.spacetoscale.creatorteam.domain.DocKind
import com.spacetoscale.creatorteam.domain.IdeaStatus
import com.spacetoscale.creatorteam.domain.ProjectStatus
import com.spacetoscale.creatorteam.domain.ReviewState
import com.spacetoscale.creatorteam.domain.TaskPriority
import com.spacetoscale.creatorteam.domain.TaskStatus
import com.spacetoscale.creatorteam.domain.TextTools
import com.spacetoscale.creatorteam.domain.VideoLength
import com.spacetoscale.creatorteam.domain.VideoStyle
import com.spacetoscale.creatorteam.thumbnail.ThumbDoc
import com.spacetoscale.creatorteam.ui.DocumentRoute
import com.spacetoscale.creatorteam.ui.LocalApp
import com.spacetoscale.creatorteam.ui.LocalNav
import com.spacetoscale.creatorteam.ui.MediaLabRoute
import com.spacetoscale.creatorteam.ui.ProductionRoute
import com.spacetoscale.creatorteam.ui.ProjectRoute
import com.spacetoscale.creatorteam.ui.ThreadRoute
import com.spacetoscale.creatorteam.ui.ThumbnailEditorRoute
import com.spacetoscale.creatorteam.ui.components.AgentAvatar
import com.spacetoscale.creatorteam.ui.components.AgentButtons
import com.spacetoscale.creatorteam.ui.components.BtnStyle
import com.spacetoscale.creatorteam.ui.components.BusyButton
import com.spacetoscale.creatorteam.ui.components.ChoiceChips
import com.spacetoscale.creatorteam.ui.components.ConfirmDialog
import com.spacetoscale.creatorteam.ui.components.CopyShareRow
import com.spacetoscale.creatorteam.ui.components.DateField
import com.spacetoscale.creatorteam.ui.components.Dropdown
import com.spacetoscale.creatorteam.ui.components.EmptyState
import com.spacetoscale.creatorteam.ui.components.Field
import com.spacetoscale.creatorteam.ui.components.MarkdownText
import com.spacetoscale.creatorteam.ui.components.Meter
import com.spacetoscale.creatorteam.ui.components.Muted
import com.spacetoscale.creatorteam.ui.components.Pill
import com.spacetoscale.creatorteam.ui.components.RemoteImage
import com.spacetoscale.creatorteam.ui.components.ScreenScaffold
import com.spacetoscale.creatorteam.ui.components.SectionTitle
import com.spacetoscale.creatorteam.ui.components.SpaceCard
import com.spacetoscale.creatorteam.ui.components.TextInputDialog
import com.spacetoscale.creatorteam.ui.components.contentWidth
import com.spacetoscale.creatorteam.ui.components.formatDate
import com.spacetoscale.creatorteam.ui.components.relativeTime
import com.spacetoscale.creatorteam.ui.theme.SpaceColors

// ---------------------------------------------------------------------------
// Projects

@Composable
fun ProjectsScreen() {
    val app = LocalApp.current
    val nav = LocalNav.current
    val projects by remember { app.projects.observeProjectsWithProgress() }.collectAsStateWithLifecycle(emptyList())
    val tasks by remember { app.projects.observeOpenTasks() }.collectAsStateWithLifecycle(emptyList())
    var filter by rememberSaveable { mutableStateOf("Active") }
    var creating by rememberSaveable { mutableStateOf(false) }
    val shown = projects.filter { when (filter) { "Active" -> it.status.isActive; "Published" -> !it.status.isActive; else -> true } }

    ScreenScaffold(
        title = "Projects",
        subtitle = "${projects.count { it.status.isActive }} active · ${tasks.size} open tasks",
        floatingActionButton = { ExtendedFloatingActionButton(onClick = { creating = true }, icon = { Icon(Icons.Filled.Add, null) }, text = { Text("New project") }, containerColor = SpaceColors.Blue) },
    ) { padding ->
        LazyColumn(
            Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(16.dp, 8.dp, 16.dp, 96.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp), horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            if (tasks.isNotEmpty()) item {
                Column(Modifier.contentWidth()) {
                    SectionTitle("Up next")
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        tasks.take(3).forEach { t -> TaskRow(t, projects.firstOrNull { it.id == t.projectId }?.title) { t.projectId?.let { nav.to(ProjectRoute(it)) } } }
                    }
                    Spacer(Modifier.height(8.dp))
                }
            }
            item { ChoiceChips(listOf("Active", "Published", "All"), filter, { it }, { filter = it }, Modifier.contentWidth().fillMaxWidth()) }
            if (shown.isEmpty()) item {
                EmptyState(Icons.Outlined.Folder, if (projects.isEmpty()) "No projects yet" else "Nothing here", "A project holds one video: its tasks, notes, script, storyboard, thumbnails and team conversations.", Modifier.contentWidth())
            }
            items(shown, key = { it.id }) { p ->
                SpaceCard(Modifier.contentWidth(), onClick = { nav.to(ProjectRoute(p.id)) }) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(p.title, style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f), maxLines = 2, overflow = TextOverflow.Ellipsis)
                        Pill(p.status.label, if (p.status == ProjectStatus.PUBLISHED) SpaceColors.Success else SpaceColors.Purple)
                    }
                    if (p.description.isNotBlank()) Muted(p.description, maxLines = 2)
                    Spacer(Modifier.height(8.dp))
                    Meter(if (p.totalTasks == 0) 0f else p.doneTasks.toFloat() / p.totalTasks)
                    Spacer(Modifier.height(4.dp))
                    Muted(listOfNotNull("${p.doneTasks}/${p.totalTasks} tasks", p.style.label, p.length.label, p.targetDate?.let { "due ${formatDate(it)}" }).joinToString(" · "))
                }
            }
        }
    }
    if (creating) ProjectDialog(null, onDismiss = { creating = false }) { p ->
        app.work.launch("new-project", onSuccess = { id: Long -> nav.to(ProjectRoute(id)) }) { app.projects.createProject(p) }
    }
}

@Composable
fun ProjectDialog(existing: ProjectEntity?, onDismiss: () -> Unit, onSave: (ProjectEntity) -> Unit) {
    var title by rememberSaveable { mutableStateOf(existing?.title ?: "") }
    var description by rememberSaveable { mutableStateOf(existing?.description ?: "") }
    var style by remember { mutableStateOf(existing?.style ?: VideoStyle.SPACE_ASTRONOMY) }
    var length by remember { mutableStateOf(existing?.length ?: VideoLength.TEN_TO_TWENTY) }
    var status by remember { mutableStateOf(existing?.status ?: ProjectStatus.IDEA) }
    var target by remember { mutableStateOf(existing?.targetDate) }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (existing == null) "New project" else "Edit project") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Field(title, { title = it }, "Video title or working title")
                Field(description, { description = it }, "What it's about", singleLine = false, minLines = 2)
                Dropdown("Status", ProjectStatus.entries.toList(), status, { it.label }, { status = it })
                Dropdown("Style", VideoStyle.entries.toList(), style, { it.label }, { style = it })
                Dropdown("Length", VideoLength.entries.toList(), length, { it.label }, { length = it })
                DateField("Target publish date", target, { target = it })
            }
        },
        confirmButton = {
            TextButton(enabled = title.isNotBlank(), onClick = {
                val base = existing ?: ProjectEntity(title = title)
                onSave(base.copy(title = title.trim(), description = description.trim(), style = style, length = length, status = status, targetDate = target))
                onDismiss()
            }) { Text("Save") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
        containerColor = SpaceColors.SurfaceHigh,
    )
}

private val projectTabs = listOf("Tasks", "Notes", "Documents", "Production", "Upload")

@Composable
fun ProjectScreen(projectId: Long) {
    val app = LocalApp.current
    val nav = LocalNav.current
    val project by remember(projectId) { app.projects.observeProject(projectId) }.collectAsStateWithLifecycle(null)
    val tasks by remember(projectId) { app.projects.observeTasks(projectId) }.collectAsStateWithLifecycle(emptyList())
    var tab by rememberSaveable { mutableIntStateOf(0) }
    var menu by remember { mutableStateOf(false) }
    var editing by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    var taskEdit by remember { mutableStateOf<TaskEntity?>(null) }
    val p = project

    ScreenScaffold(
        title = p?.title ?: "Project",
        subtitle = p?.let { "${it.status.label} · ${it.style.label} · ${it.length.label}" },
        onBack = { nav.back() },
        actions = {
            IconButton(onClick = { menu = true }) { Icon(Icons.Filled.MoreVert, "More") }
            DropdownMenu(menu, { menu = false }) {
                DropdownMenuItem(text = { Text("Edit project") }, leadingIcon = { Icon(Icons.Filled.Edit, null) }, onClick = { menu = false; editing = true })
                DropdownMenuItem(text = { Text("Delete project", color = SpaceColors.Error) }, leadingIcon = { Icon(Icons.Filled.Delete, null, tint = SpaceColors.Error) }, onClick = { menu = false; deleting = true })
            }
        },
        floatingActionButton = {
            if (tab == 0) ExtendedFloatingActionButton(onClick = { taskEdit = TaskEntity(projectId = projectId, title = "") }, icon = { Icon(Icons.Filled.Add, null) }, text = { Text("Task") }, containerColor = SpaceColors.Blue)
        },
    ) { padding ->
        if (p == null) return@ScreenScaffold
        LazyColumn(
            Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(16.dp, 4.dp, 16.dp, 96.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp), horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            item {
                SpaceCard(Modifier.contentWidth()) {
                    val done = tasks.count { it.status == TaskStatus.DONE }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text("${done} of ${tasks.size} tasks done", style = MaterialTheme.typography.titleSmall)
                            Muted(p.targetDate?.let { "Target date ${formatDate(it)}" } ?: "No target date")
                        }
                        Dropdown("Status", ProjectStatus.entries.toList(), p.status, { it.label }, { s -> app.work.launch("proj-status") { app.projects.updateProject(p.copy(status = s)) } }, Modifier.width(170.dp))
                    }
                    Spacer(Modifier.height(8.dp))
                    Meter(if (tasks.isEmpty()) 0f else done.toFloat() / tasks.size)
                    if (p.description.isNotBlank()) { Spacer(Modifier.height(8.dp)); Text(p.description, style = MaterialTheme.typography.bodySmall, color = SpaceColors.TextMuted) }
                    tasks.firstOrNull { it.status != TaskStatus.DONE }?.let {
                        Spacer(Modifier.height(8.dp))
                        Muted("Next: ${it.title} (${it.assignee.label})")
                    }
                }
            }
            item {
                PrimaryScrollableTabRow(selectedTabIndex = tab, containerColor = Color.Transparent, edgePadding = 0.dp, modifier = Modifier.contentWidth()) {
                    projectTabs.forEachIndexed { i, t -> Tab(selected = tab == i, onClick = { tab = i }, text = { Text(t, maxLines = 1, softWrap = false) }) }
                }
            }
            when (tab) {
                0 -> tasksTab(tasks, onEdit = { taskEdit = it })
                1 -> notesTab(projectId)
                2 -> documentsTab(projectId)
                3 -> productionTab(p)
                4 -> uploadTab(projectId)
            }
        }
    }
    if (editing && p != null) ProjectDialog(p, onDismiss = { editing = false }) { u -> app.work.launch("proj-save") { app.projects.updateProject(u) } }
    if (deleting && p != null) ConfirmDialog("Delete project?", "Deletes \"${p.title}\" with its tasks, notes, documents and production. Conversations and thumbnails are kept.", "Delete", onConfirm = {
        app.work.launch("proj-delete") { app.projects.deleteProject(p) }
        nav.back()
    }, onDismiss = { deleting = false }, destructive = true)
    taskEdit?.let { t -> TaskDialog(t, onDismiss = { taskEdit = null }) }
}

private fun LazyListScope.tasksTab(tasks: List<TaskEntity>, onEdit: (TaskEntity) -> Unit) {
    if (tasks.isEmpty()) item {
        EmptyState(Icons.Filled.Check, "No tasks yet", "Add tasks for yourself, or hand research, scripting and checking to ChatGPT and Claude.", Modifier.contentWidth())
    }
    items(tasks, key = { "t${it.id}" }) { t -> TaskCard(t, onEdit) }
}

@Composable
private fun TaskCard(t: TaskEntity, onEdit: (TaskEntity) -> Unit) {
    val app = LocalApp.current
    val nav = LocalNav.current
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val running by app.work.running.collectAsStateWithLifecycle()
    var rejecting by remember { mutableStateOf(false) }
    var showResult by rememberSaveable(t.id) { mutableStateOf(false) }
    SpaceCard(Modifier.contentWidth(), onClick = { onEdit(t) }, padding = 12.dp, accent = if (t.aiReview == ReviewState.PENDING) SpaceColors.Claude else null) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Checkbox(
                checked = t.status == TaskStatus.DONE,
                onCheckedChange = { c -> app.work.launch("task-done-${t.id}") { app.projects.setTaskDone(t, c) } },
                colors = CheckboxDefaults.colors(checkedColor = SpaceColors.Success),
            )
            Column(Modifier.weight(1f)) {
                Text(
                    t.title, style = MaterialTheme.typography.bodyMedium, maxLines = 3, overflow = TextOverflow.Ellipsis,
                    textDecoration = if (t.status == TaskStatus.DONE) TextDecoration.LineThrough else null,
                    color = if (t.status == TaskStatus.DONE) SpaceColors.TextMuted else SpaceColors.Text,
                )
                Muted(listOfNotNull(
                    t.status.label.takeIf { t.status == TaskStatus.IN_PROGRESS },
                    "${t.priority.label} priority".takeIf { t.priority != TaskPriority.NORMAL },
                    t.dueDate?.let { d -> if (t.status != TaskStatus.DONE && d < System.currentTimeMillis() - 86_400_000) "Overdue · ${formatDate(d)}" else "Due ${formatDate(d)}" },
                ).joinToString(" · ").ifBlank { "No deadline" })
            }
            AgentAvatar(t.assignee.agent, 26.dp)
        }
        val agent = t.assignee.agent
        if (agent.isAi && t.status != TaskStatus.DONE) {
            Spacer(Modifier.height(6.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                BusyButton(
                    if (t.aiResult == null) "Run with ${agent.label}" else "Run again", running.containsKey("task-run-${t.id}"),
                    onClick = { app.work.launch("task-run-${t.id}", "${agent.label} is working on the task", success = "${agent.label} finished. Review the result.") { app.projects.runTask(t) } },
                    enabled = conn.signedIn, icon = Icons.Filled.AutoAwesome, style = BtnStyle.OUTLINED, color = agent.color,
                )
                if (!conn.signedIn) { Spacer(Modifier.width(8.dp)); Muted("Connect the backend to run AI tasks") }
            }
        }
        t.aiResult?.let { result ->
            Spacer(Modifier.height(8.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("${t.assignee.label}'s result", style = MaterialTheme.typography.labelLarge, modifier = Modifier.weight(1f))
                when (t.aiReview) {
                    ReviewState.PENDING -> Pill("Awaiting review", SpaceColors.Claude)
                    ReviewState.APPROVED -> Pill("Approved", SpaceColors.Success)
                    ReviewState.REJECTED -> Pill("Rejected", SpaceColors.Error)
                    else -> Unit
                }
            }
            if (showResult) MarkdownText(result) else Muted(result.take(240) + if (result.length > 240) "…" else "", maxLines = 4)
            TextButton(onClick = { showResult = !showResult }) { Text(if (showResult) "Hide result" else "Read result") }
            if (t.aiReview == ReviewState.PENDING) {
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    BusyButton("Approve", running.containsKey("task-approve-${t.id}"), { app.work.launch("task-approve-${t.id}", success = "Approved and saved to the project's documents") { app.projects.approveTaskResult(t) } }, icon = Icons.Filled.Check, style = BtnStyle.OUTLINED, color = SpaceColors.Success)
                    BusyButton("Reject", false, { rejecting = true }, icon = Icons.Filled.Close, style = BtnStyle.OUTLINED, color = SpaceColors.Error)
                }
            }
            BusyButton("Discuss with the team", running.containsKey("task-discuss-${t.id}"), {
                app.work.launch("task-discuss-${t.id}", onSuccess = { id: Long -> nav.to(ThreadRoute(id)) }) {
                    app.collab.startDiscussion("Task: ${t.title}", t.projectId, t.assignee.agent, result)
                }
            }, icon = Icons.Filled.Forum, style = BtnStyle.TEXT)
        }
    }
    if (rejecting) TextInputDialog(
        "Reject the result", "What should change?", confirm = "Reject", singleLine = false, allowEmpty = true,
        message = "Your feedback is added to the task notes so the next run takes it into account.",
        onConfirm = { fb -> app.work.launch("task-reject-${t.id}") { app.projects.rejectTaskResult(t, fb) } },
        onDismiss = { rejecting = false },
    )
}

@Composable
fun TaskDialog(task: TaskEntity, onDismiss: () -> Unit) {
    val app = LocalApp.current
    var title by rememberSaveable { mutableStateOf(task.title) }
    var notes by rememberSaveable { mutableStateOf(task.notes) }
    var assignee by remember { mutableStateOf(task.assignee) }
    var priority by remember { mutableStateOf(task.priority) }
    var status by remember { mutableStateOf(task.status) }
    var due by remember { mutableStateOf(task.dueDate) }
    var confirmDelete by remember { mutableStateOf(false) }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (task.id == 0L) "New task" else "Edit task") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Field(title, { title = it }, "Task", singleLine = false, maxLines = 3)
                Field(notes, { notes = it }, "Details / instructions", singleLine = false, minLines = 2, maxLines = 8)
                Text("Assigned to", style = MaterialTheme.typography.bodySmall, color = SpaceColors.TextMuted)
                ChoiceChips(Assignee.entries.toList(), assignee, { it.label }, { assignee = it })
                if (assignee != Assignee.ME) Muted("${assignee.label} can do this task for you with \"Run\". You approve or reject the result.")
                Text("Priority", style = MaterialTheme.typography.bodySmall, color = SpaceColors.TextMuted)
                ChoiceChips(TaskPriority.entries.toList(), priority, { it.label }, { priority = it })
                Text("Status", style = MaterialTheme.typography.bodySmall, color = SpaceColors.TextMuted)
                ChoiceChips(TaskStatus.entries.toList(), status, { it.label }, { status = it })
                DateField("Deadline", due, { due = it })
                if (task.id != 0L) TextButton(onClick = { confirmDelete = true }) { Text("Delete task", color = SpaceColors.Error) }
            }
        },
        confirmButton = {
            TextButton(enabled = title.isNotBlank(), onClick = {
                val t = task.copy(title = title.trim(), notes = notes.trim(), assignee = assignee, priority = priority, status = status, dueDate = due)
                app.work.launch("task-save") { app.projects.saveTask(t) }
                onDismiss()
            }) { Text("Save") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
        containerColor = SpaceColors.SurfaceHigh,
    )
    if (confirmDelete) ConfirmDialog("Delete task?", "\"${task.title}\" will be removed.", "Delete", onConfirm = {
        app.work.launch("task-delete") { app.projects.deleteTask(task) }
        onDismiss()
    }, onDismiss = { confirmDelete = false }, destructive = true)
}

private fun LazyListScope.notesTab(projectId: Long) {
    item(key = "notes") { NotesList(projectId) }
}

@Composable
private fun NotesList(projectId: Long) {
    val app = LocalApp.current
    val notes by remember(projectId) { app.projects.observeNotes(projectId) }.collectAsStateWithLifecycle(emptyList())
    var edit by remember { mutableStateOf<NoteEntity?>(null) }
    Column(Modifier.contentWidth(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        BusyButton("Add note", false, { edit = NoteEntity(projectId = projectId, title = "") }, icon = Icons.Filled.Add, style = BtnStyle.TONAL)
        if (notes.isEmpty()) EmptyState(Icons.Outlined.StickyNote2, "No notes", "Keep research, sources, ideas and reminders for this video here.")
        notes.forEach { n ->
            SpaceCard(onClick = { edit = n }, padding = 12.dp) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    if (n.pinned) { Icon(Icons.Filled.PushPin, null, tint = SpaceColors.Warning, modifier = Modifier.padding(end = 6.dp)) }
                    Text(n.title.ifBlank { "Untitled note" }, style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                    Muted(relativeTime(n.updatedAt))
                }
                if (n.body.isNotBlank()) Muted(n.body, maxLines = 4)
            }
        }
    }
    edit?.let { n ->
        var title by rememberSaveable(n.id) { mutableStateOf(n.title) }
        var body by rememberSaveable(n.id) { mutableStateOf(n.body) }
        var pinned by remember(n.id) { mutableStateOf(n.pinned) }
        AlertDialog(
            onDismissRequest = { edit = null },
            title = { Text(if (n.id == 0L) "New note" else "Edit note") },
            text = {
                Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Field(title, { title = it }, "Title")
                    Field(body, { body = it }, "Note", singleLine = false, minLines = 5, maxLines = 16)
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Checkbox(pinned, { pinned = it }); Text("Pin to top")
                    }
                    if (n.id != 0L) TextButton(onClick = { app.work.launch("note-del") { app.projects.deleteNote(n) }; edit = null }) { Text("Delete note", color = SpaceColors.Error) }
                }
            },
            confirmButton = { TextButton(enabled = title.isNotBlank() || body.isNotBlank(), onClick = { app.work.launch("note-save") { app.projects.saveNote(n.copy(title = title.trim(), body = body.trim(), pinned = pinned)) }; edit = null }) { Text("Save") } },
            dismissButton = { TextButton(onClick = { edit = null }) { Text("Cancel") } },
            containerColor = SpaceColors.SurfaceHigh,
        )
    }
}

private fun LazyListScope.documentsTab(projectId: Long) {
    item(key = "docs") { DocumentsList(projectId) }
}

@Composable
private fun DocumentsList(projectId: Long?) {
    val app = LocalApp.current
    val nav = LocalNav.current
    val docs by remember(projectId) { if (projectId != null) app.projects.observeDocuments(projectId) else app.projects.observeAllDocuments() }.collectAsStateWithLifecycle(emptyList())
    var creating by remember { mutableStateOf(false) }
    Column(Modifier.contentWidth(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        BusyButton("New document", false, { creating = true }, icon = Icons.Filled.Add, style = BtnStyle.TONAL)
        if (docs.isEmpty()) EmptyState(Icons.Outlined.Article, "No documents", "Scripts, storyboards, approved AI answers and analyses you save appear here.")
        docs.forEach { d -> DocumentRow(d) { nav.to(DocumentRoute(d.id)) } }
    }
    if (creating) {
        var title by rememberSaveable { mutableStateOf("") }
        var kind by remember { mutableStateOf(DocKind.SCRIPT) }
        AlertDialog(
            onDismissRequest = { creating = false },
            title = { Text("New document") },
            text = { Column(verticalArrangement = Arrangement.spacedBy(8.dp)) { Field(title, { title = it }, "Title"); Dropdown("Type", DocKind.entries.toList(), kind, { it.label }, { kind = it }) } },
            confirmButton = {
                TextButton(enabled = title.isNotBlank(), onClick = {
                    creating = false
                    app.work.launch("doc-new", onSuccess = { id: Long -> nav.to(DocumentRoute(id)) }) { app.projects.saveDocument(DocumentEntity(projectId = projectId, kind = kind, title = title.trim(), body = "")) }
                }) { Text("Create") }
            },
            dismissButton = { TextButton(onClick = { creating = false }) { Text("Cancel") } },
            containerColor = SpaceColors.SurfaceHigh,
        )
    }
}

@Composable
fun DocumentRow(d: DocumentEntity, onClick: () -> Unit) {
    SpaceCard(onClick = onClick, padding = 12.dp) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            AgentAvatar(d.author, 24.dp)
            Spacer(Modifier.width(8.dp))
            Column(Modifier.weight(1f)) {
                Text(d.title, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Muted("${d.kind.label} · ${TextTools.wordCount(d.body)} words · ${relativeTime(d.updatedAt)}")
            }
            if (d.review == ReviewState.APPROVED) Pill("Approved", SpaceColors.Success)
        }
    }
}

private fun LazyListScope.productionTab(p: ProjectEntity) {
    item(key = "production") { ProductionLinks(p) }
}

@Composable
private fun ProductionLinks(p: ProjectEntity) {
    val app = LocalApp.current
    val nav = LocalNav.current
    val production by remember(p.id) { app.studio.observeForProject(p.id) }.collectAsStateWithLifecycle(null)
    val thumbs by remember { app.thumbnails.observeAll() }.collectAsStateWithLifecycle(emptyList())
    val threads by remember(p.id) { app.collab.observeThreadsForProject(p.id) }.collectAsStateWithLifecycle(emptyList())
    val running by app.work.running.collectAsStateWithLifecycle()
    Column(Modifier.contentWidth(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        SectionTitle("Video production studio")
        val prod = production
        if (prod == null) {
            SpaceCard {
                Muted("Plan this video in the studio: brief, script, narration, storyboard, music, visuals, editing notes and a production checklist.")
                Spacer(Modifier.height(8.dp))
                BusyButton("Open in studio", running.containsKey("prod-create-${p.id}"), {
                    app.work.launch("prod-create-${p.id}", onSuccess = { id: Long -> nav.to(ProductionRoute(id)) }) {
                        app.studio.create(p.id, p.title, ProductionEntity(projectId = p.id, topic = p.description, style = p.style, length = p.length))
                    }
                }, icon = Icons.Outlined.Movie)
            }
        } else {
            SpaceCard(onClick = { nav.to(ProductionRoute(prod.id)) }) {
                Text("${prod.format.label} · ${prod.style.label}", style = MaterialTheme.typography.titleSmall)
                Muted("${prod.length.label} · updated ${relativeTime(prod.updatedAt)}")
            }
        }
        SectionTitle("Thumbnails") {
            TextButton(onClick = {
                app.work.launch("thumb-new-${p.id}", onSuccess = { id: Long -> nav.to(ThumbnailEditorRoute(id)) }) { app.thumbnails.create(p.title, ThumbDoc.preset("centre", p.title), p.id) }
            }) { Text("New thumbnail") }
        }
        val mine = thumbs.filter { it.projectId == p.id }
        if (mine.isEmpty()) Muted("No thumbnails for this project yet.")
        mine.forEach { t ->
            SpaceCard(onClick = { nav.to(ThumbnailEditorRoute(t.id)) }, padding = 10.dp) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    RemoteImage(t.previewPath, null, Modifier.width(120.dp).aspectRatio(16f / 9f).clip(RoundedCornerShape(8.dp)), version = t.updatedAt)
                    Spacer(Modifier.width(10.dp))
                    Text(t.name, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
                }
            }
        }
        SectionTitle("Team conversations") {
            TextButton(onClick = {
                app.work.launch("proj-thread-${p.id}", onSuccess = { id: Long -> nav.to(ThreadRoute(id)) }) { app.collab.projectThread(p.id, p.title) }
            }) { Text("Open project chat") }
        }
        if (threads.isEmpty()) Muted("No conversations linked to this project yet.")
        threads.forEach { t ->
            SpaceCard(onClick = { nav.to(ThreadRoute(t.id)) }, padding = 12.dp) {
                Row { Text(t.title, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f)); Muted(relativeTime(t.updatedAt)) }
            }
        }
        SectionTitle("Media")
        TextButton(onClick = { nav.to(MediaLabRoute(0)) }) { Text("Open Voice & Media Lab") }
    }
}

private fun LazyListScope.uploadTab(projectId: Long) {
    item(key = "upload") { UploadChecklist(projectId) }
}

@Composable
private fun UploadChecklist(projectId: Long) {
    val app = LocalApp.current
    val items by remember(projectId) { app.projects.observeUploadChecklist(projectId) }.collectAsStateWithLifecycle(emptyList())
    LaunchedEffect(projectId) { app.projects.ensureUploadChecklist(projectId) }
    ChecklistView(items, "Upload checklist", onToggle = { app.work.launch("chk-${it.id}") { app.projects.toggleChecklistItem(it) } }, onReset = { app.work.launch("chk-reset") { app.projects.resetChecklist(Checklists.UPLOAD, projectId) } })
}

@Composable
fun ChecklistView(items: List<ChecklistItemEntity>, title: String, onToggle: (ChecklistItemEntity) -> Unit, onReset: () -> Unit) {
    Column(Modifier.contentWidth(), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        val done = items.count { it.done }
        SectionTitle("$title · $done/${items.size}") { TextButton(onClick = onReset) { Text("Reset") } }
        Meter(if (items.isEmpty()) 0f else done.toFloat() / items.size, color = SpaceColors.Success)
        items.groupBy { it.category }.forEach { (cat, list) ->
            Spacer(Modifier.height(6.dp))
            Text(cat, style = MaterialTheme.typography.labelLarge, color = SpaceColors.Cyan)
            list.forEach { item ->
                Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(8.dp)), verticalAlignment = Alignment.CenterVertically) {
                    Checkbox(item.done, { onToggle(item) }, colors = CheckboxDefaults.colors(checkedColor = SpaceColors.Success))
                    Text(item.text, style = MaterialTheme.typography.bodyMedium, color = if (item.done) SpaceColors.TextMuted else SpaceColors.Text,
                        textDecoration = if (item.done) TextDecoration.LineThrough else null)
                }
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Ideas

@Composable
fun IdeasScreen() {
    val app = LocalApp.current
    val nav = LocalNav.current
    val ideas by remember { app.projects.observeIdeas() }.collectAsStateWithLifecycle(emptyList())
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val running by app.work.running.collectAsStateWithLifecycle()
    var focus by rememberSaveable { mutableStateOf("") }
    var adding by remember { mutableStateOf(false) }
    ScreenScaffold(title = "Video ideas", onBack = { nav.back() }, actions = { IconButton(onClick = { adding = true }) { Icon(Icons.Filled.Add, "Add idea") } }) { padding ->
        LazyColumn(
            Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(16.dp, 8.dp, 16.dp, 32.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp), horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            item {
                SpaceCard(Modifier.contentWidth()) {
                    Text("Ask for ideas", style = MaterialTheme.typography.titleSmall)
                    Muted("Uses your channel profile, existing projects and your best-performing videos in the analyser.")
                    Spacer(Modifier.height(6.dp))
                    Field(focus, { focus = it }, "Focus (optional)", placeholder = "e.g. Shorts about black holes, or series ideas")
                    Spacer(Modifier.height(8.dp))
                    AgentButtons("Ideas from", busy = { a -> running.containsKey("ideas-${a.name}") }, enabled = { conn.signedIn }, onClick = { a ->
                        app.work.launch("ideas-${a.name}", "${a.label} is brainstorming", onSuccess = { n: Int -> app.work.message("${a.label} added $n ideas.") }) { app.projects.generateIdeas(a, focus) }
                    })
                    if (!conn.signedIn) Muted("Connect your backend in Settings to generate ideas. You can still add your own.")
                }
            }
            if (ideas.isEmpty()) item { EmptyState(Icons.Outlined.Lightbulb, "No ideas yet", "Generate some or add your own.", Modifier.contentWidth()) }
            items(ideas, key = { it.id }) { idea -> IdeaCard(idea) }
        }
    }
    if (adding) {
        var title by rememberSaveable { mutableStateOf("") }
        var hook by rememberSaveable { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { adding = false },
            title = { Text("New idea") },
            text = { Column(verticalArrangement = Arrangement.spacedBy(8.dp)) { Field(title, { title = it }, "Idea / working title"); Field(hook, { hook = it }, "Hook or angle", singleLine = false) } },
            confirmButton = { TextButton(enabled = title.isNotBlank(), onClick = { adding = false; app.work.launch("idea-add") { app.projects.saveIdea(IdeaEntity(title = title.trim(), hook = hook.trim())) } }) { Text("Add") } },
            dismissButton = { TextButton(onClick = { adding = false }) { Text("Cancel") } },
            containerColor = SpaceColors.SurfaceHigh,
        )
    }
}

@Composable
private fun IdeaCard(idea: IdeaEntity) {
    val app = LocalApp.current
    val nav = LocalNav.current
    SpaceCard(Modifier.contentWidth(), accent = if (idea.status == IdeaStatus.SHORTLISTED) SpaceColors.Warning else null) {
        Row(verticalAlignment = Alignment.Top) {
            AgentAvatar(idea.source, 24.dp)
            Spacer(Modifier.width(8.dp))
            Column(Modifier.weight(1f)) {
                Text(idea.title, style = MaterialTheme.typography.titleSmall)
                if (idea.hook.isNotBlank()) Text(idea.hook, style = MaterialTheme.typography.bodySmall, color = SpaceColors.Text)
                if (idea.description.isNotBlank()) Muted(idea.description)
                Muted("${idea.status.label} · ${relativeTime(idea.createdAt)}")
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            if (idea.status != IdeaStatus.USED) TextButton(onClick = { app.work.launch("idea-proj-${idea.id}", success = "Project created", onSuccess = { id: Long -> nav.to(ProjectRoute(id)) }) { app.projects.ideaToProject(idea) } }) { Text("Make project") }
            if (idea.status == IdeaStatus.NEW) TextButton(onClick = { app.work.launch("idea-${idea.id}") { app.projects.setIdeaStatus(idea, IdeaStatus.SHORTLISTED) } }) { Text("Shortlist") }
            TextButton(onClick = { app.work.launch("idea-${idea.id}") { app.projects.setIdeaStatus(idea, IdeaStatus.DISMISSED) } }) { Text("Dismiss", color = SpaceColors.TextMuted) }
        }
    }
}

// ---------------------------------------------------------------------------
// Documents

@Composable
fun DocumentsScreen() {
    val nav = LocalNav.current
    ScreenScaffold(title = "Documents", subtitle = "Scripts, storyboards, approved AI work and analyses", onBack = { nav.back() }) { padding ->
        LazyColumn(Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            item { DocumentsList(null) }
        }
    }
}

@Composable
fun DocumentScreen(id: Long) {
    val app = LocalApp.current
    val nav = LocalNav.current
    val doc by remember(id) { app.projects.observeDocument(id) }.collectAsStateWithLifecycle(null)
    val projects by remember { app.projects.observeProjects() }.collectAsStateWithLifecycle(emptyList())
    var editing by rememberSaveable { mutableStateOf(false) }
    var body by rememberSaveable { mutableStateOf<String?>(null) }
    var title by rememberSaveable { mutableStateOf<String?>(null) }
    var deleting by remember { mutableStateOf(false) }
    val d = doc
    LaunchedEffect(d?.id) { if (d != null && d.body.isEmpty() && body == null) editing = true }
    ScreenScaffold(
        title = d?.title ?: "Document",
        subtitle = d?.let { "${it.kind.label} · ${it.author.label} · ${TextTools.wordCount(it.body)} words · about ${TextTools.spokenSeconds(it.body) / 60} min spoken" },
        onBack = { nav.back() },
        actions = {
            if (d != null) {
                if (editing) {
                    TextButton(onClick = {
                        val updated = d.copy(title = (title ?: d.title).ifBlank { d.title }, body = body ?: d.body)
                        app.work.launch("doc-save", success = "Saved") { app.projects.saveDocument(updated) }
                        editing = false
                    }) { Text("Save") }
                } else {
                    IconButton(onClick = { body = d.body; title = d.title; editing = true }) { Icon(Icons.Filled.Edit, "Edit") }
                    CopyShareRow(d.body, d.title)
                    IconButton(onClick = { deleting = true }) { Icon(Icons.Filled.Delete, "Delete") }
                }
            }
        },
    ) { padding ->
        if (d == null) return@ScreenScaffold
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Column(Modifier.contentWidth()) {
                if (editing) {
                    Field(title ?: d.title, { title = it }, "Title")
                    Spacer(Modifier.height(8.dp))
                    Dropdown("Project", listOf<ProjectEntity?>(null) + projects, projects.firstOrNull { it.id == d.projectId }, { it?.title ?: "No project" }, { p ->
                        app.work.launch("doc-proj") { app.projects.saveDocument(d.copy(projectId = p?.id)) }
                    })
                    Spacer(Modifier.height(8.dp))
                    Field(body ?: d.body, { body = it }, "Text", singleLine = false, minLines = 14, maxLines = 400)
                    Muted("${TextTools.wordCount(body ?: d.body)} words")
                } else {
                    SpaceCard {
                        if (d.body.isBlank()) Muted("Empty document. Tap edit to write.") else MarkdownText(d.body)
                    }
                    Spacer(Modifier.height(8.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        BusyButton("Make narration", false, { app.narrationHandoff.value = d.body; nav.to(MediaLabRoute(0)) }, style = BtnStyle.TONAL)
                        BusyButton("Discuss with team", false, {
                            app.work.launch("doc-discuss", onSuccess = { tid: Long -> nav.to(ThreadRoute(tid)) }) { app.collab.startDiscussion(d.title, d.projectId, Agent.OWNER, d.body) }
                        }, style = BtnStyle.TONAL)
                    }
                }
            }
        }
    }
    if (deleting && d != null) ConfirmDialog("Delete document?", "\"${d.title}\" will be removed from this phone.", "Delete", onConfirm = {
        app.work.launch("doc-del") { app.projects.deleteDocument(d) }
        nav.back()
    }, onDismiss = { deleting = false }, destructive = true)
}
