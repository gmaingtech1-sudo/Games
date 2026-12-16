package com.spacetoscale.creatorteam.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AutoFixHigh
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.RateReview
import androidx.compose.material.icons.outlined.AttachFile
import androidx.compose.material.icons.outlined.Forum
import androidx.compose.material.icons.outlined.Lightbulb
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.spacetoscale.creatorteam.data.db.MessageEntity
import com.spacetoscale.creatorteam.data.db.ProjectEntity
import com.spacetoscale.creatorteam.domain.Agent
import com.spacetoscale.creatorteam.domain.DocKind
import com.spacetoscale.creatorteam.domain.MessageKind
import com.spacetoscale.creatorteam.domain.ReviewState
import com.spacetoscale.creatorteam.domain.TextTools
import com.spacetoscale.creatorteam.ui.LocalApp
import com.spacetoscale.creatorteam.ui.LocalNav
import com.spacetoscale.creatorteam.ui.MediaLabRoute
import com.spacetoscale.creatorteam.ui.SettingsRoute
import com.spacetoscale.creatorteam.ui.ThreadRoute
import com.spacetoscale.creatorteam.ui.components.AgentAvatar
import com.spacetoscale.creatorteam.ui.components.ChoiceChips
import com.spacetoscale.creatorteam.ui.components.ConfirmDialog
import com.spacetoscale.creatorteam.ui.components.Dropdown
import com.spacetoscale.creatorteam.ui.components.EmptyState
import com.spacetoscale.creatorteam.ui.components.Field
import com.spacetoscale.creatorteam.ui.components.MarkdownText
import com.spacetoscale.creatorteam.ui.components.Muted
import com.spacetoscale.creatorteam.ui.components.NeedsSetupCard
import com.spacetoscale.creatorteam.ui.components.Pill
import com.spacetoscale.creatorteam.ui.components.ScreenScaffold
import com.spacetoscale.creatorteam.ui.components.SpaceCard
import com.spacetoscale.creatorteam.ui.components.TextInputDialog
import com.spacetoscale.creatorteam.ui.components.contentWidth
import com.spacetoscale.creatorteam.ui.components.copyToClipboard
import com.spacetoscale.creatorteam.ui.components.formatDateTime
import com.spacetoscale.creatorteam.ui.components.relativeTime
import com.spacetoscale.creatorteam.ui.components.shareText
import com.spacetoscale.creatorteam.ui.theme.SpaceColors

// ---------------------------------------------------------------------------
// Conversation list

@Composable
fun TeamScreen() {
    val app = LocalApp.current
    val nav = LocalNav.current
    val threads by remember { app.collab.observeThreads() }.collectAsStateWithLifecycle(emptyList())
    val projects by remember { app.projects.observeProjects() }.collectAsStateWithLifecycle(emptyList())
    val conn by app.connection.state.collectAsStateWithLifecycle()
    var creating by rememberSaveable { mutableStateOf(false) }

    ScreenScaffold(
        title = "AI team",
        subtitle = "You direct · ChatGPT researches and writes · Claude reviews",
        floatingActionButton = {
            ExtendedFloatingActionButton(onClick = { creating = true }, icon = { Icon(Icons.Filled.Add, null) }, text = { Text("New conversation") }, containerColor = SpaceColors.Blue)
        },
    ) { padding ->
        LazyColumn(
            Modifier.fillMaxSize().padding(padding),
            contentPadding = PaddingValues(16.dp, 8.dp, 16.dp, 96.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            item {
                Column(Modifier.contentWidth()) {
                    TeamRoles()
                    if (!conn.signedIn) {
                        Spacer(Modifier.height(10.dp))
                        NeedsSetupCard(
                            "ChatGPT and Claude are awaiting setup",
                            "Connect your backend and add an OpenAI API key and an Anthropic API key to it. ChatGPT Plus and Claude.ai subscriptions don't include API access; API usage is billed separately by each company.",
                            onClick = { nav.to(SettingsRoute) },
                        )
                    } else if (!conn.chatGptReady || !conn.claudeReady) {
                        Spacer(Modifier.height(10.dp))
                        NeedsSetupCard(
                            "${listOfNotNull("ChatGPT".takeIf { !conn.chatGptReady }, "Claude".takeIf { !conn.claudeReady }).joinToString(" and ")} not configured on your backend",
                            "Add the missing API key to the backend's environment (OPENAI_API_KEY / ANTHROPIC_API_KEY) and restart it.",
                            onClick = { nav.to(SettingsRoute) },
                        )
                    }
                }
            }
            if (threads.isEmpty()) item {
                EmptyState(Icons.Outlined.Forum, "No conversations yet", "Start one to brief the team, share a script for review, or compare ChatGPT's and Claude's answers side by side.", Modifier.contentWidth())
            }
            items(threads, key = { it.id }) { t ->
                SpaceCard(Modifier.contentWidth(), onClick = { nav.to(ThreadRoute(t.id)) }) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(t.title, style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Muted(relativeTime(t.updatedAt))
                    }
                    t.projectId?.let { pid -> projects.firstOrNull { it.id == pid }?.let { Muted("Project: ${it.title}") } }
                }
            }
        }
    }
    if (creating) {
        NewThreadDialog(projects, onDismiss = { creating = false }) { title, projectId ->
            app.work.launch("new-thread", onSuccess = { id: Long -> nav.to(ThreadRoute(id)) }) { app.collab.createThread(title, projectId) }
        }
    }
}

@Composable
private fun TeamRoles() {
    SpaceCard {
        Text("How the team works", style = MaterialTheme.typography.titleSmall)
        Spacer(Modifier.height(8.dp))
        for (a in listOf(Agent.OWNER, Agent.CHATGPT, Agent.CLAUDE)) {
            Row(Modifier.padding(vertical = 3.dp), verticalAlignment = Alignment.CenterVertically) {
                AgentAvatar(a, 24.dp)
                Spacer(Modifier.width(8.dp))
                Text(a.label, style = MaterialTheme.typography.labelLarge, modifier = Modifier.width(72.dp))
                Muted(a.role)
            }
        }
        Spacer(Modifier.height(6.dp))
        Muted("Every AI suggestion waits for your approval. Approvals and rejections are logged in the conversation so both AIs follow your decisions.")
    }
}

@Composable
private fun NewThreadDialog(projects: List<ProjectEntity>, onDismiss: () -> Unit, onCreate: (String, Long?) -> Unit) {
    var title by rememberSaveable { mutableStateOf("") }
    var project by remember { mutableStateOf<ProjectEntity?>(null) }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("New conversation") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Field(title, { title = it }, "Topic", placeholder = "e.g. Black holes documentary script")
                Dropdown("Project (optional)", listOf<ProjectEntity?>(null) + projects, project, { it?.title ?: "No project" }, { project = it })
            }
        },
        confirmButton = { TextButton(onClick = { onCreate(title.ifBlank { "New conversation" }, project?.id); onDismiss() }) { Text("Create") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
        containerColor = SpaceColors.SurfaceHigh,
    )
}

// ---------------------------------------------------------------------------
// A conversation

private sealed interface ThreadItem {
    data class Single(val m: MessageEntity) : ThreadItem
    data class Compare(val group: String, val ms: List<MessageEntity>) : ThreadItem
}

private fun buildItems(messages: List<MessageEntity>): List<ThreadItem> {
    val out = mutableListOf<ThreadItem>()
    val seen = mutableSetOf<String>()
    for (m in messages) {
        val g = m.compareGroup
        if (g == null) { out += ThreadItem.Single(m); continue }
        if (g in seen) continue
        seen += g
        val ms = messages.filter { it.compareGroup == g }
        out += if (ms.size > 1) ThreadItem.Compare(g, ms) else ThreadItem.Single(m)
    }
    return out
}

private val templates = listOf(
    "Script" to "Write a full script for a video about: ",
    "Hook" to "Write 5 alternative opening hooks (first 15 seconds) for a video about: ",
    "Titles" to "Suggest 10 YouTube titles, ranked by likely click-through, for a video about: ",
    "Research" to "Research this topic for a documentary. List the key facts, numbers and sources I should check: ",
    "Outline" to "Plan the structure of a documentary about this, with sections and timings: ",
    "Review" to "Review the following script for accuracy, pacing and retention. Be specific:\n\n",
    "Plan" to "Make a 4-week content plan for the channel focusing on: ",
)

@Composable
fun ThreadScreen(threadId: Long) {
    val app = LocalApp.current
    val nav = LocalNav.current
    val context = LocalContext.current
    val thread by remember(threadId) { app.collab.observeThread(threadId) }.collectAsStateWithLifecycle(null)
    val messages by remember(threadId) { app.collab.observeMessages(threadId) }.collectAsStateWithLifecycle(emptyList())
    val projects by remember { app.projects.observeProjects() }.collectAsStateWithLifecycle(emptyList())
    val documents by remember { app.projects.observeAllDocuments() }.collectAsStateWithLifecycle(emptyList())
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val running by app.work.running.collectAsStateWithLifecycle()
    val waiting = running.entries.filter { it.key.startsWith("thread-$threadId-") }.map { it.value }
    var text by rememberSaveable { mutableStateOf("") }
    var target by rememberSaveable { mutableStateOf("Both") }
    var menu by remember { mutableStateOf(false) }
    var renaming by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    var attach by remember { mutableStateOf(false) }
    var templateMenu by remember { mutableStateOf(false) }
    var saveTarget by remember { mutableStateOf<MessageEntity?>(null) }
    var rejectTarget by remember { mutableStateOf<MessageEntity?>(null) }
    val listState = rememberLazyListState()
    val items = remember(messages) { buildItems(messages) }

    LaunchedEffect(items.size, waiting.size) { if (items.isNotEmpty()) listState.animateScrollToItem(items.size + if (waiting.isNotEmpty()) 1 else 0) }

    fun act(key: String, label: String, block: suspend () -> Unit) = app.work.launch("thread-$threadId-$key", label) { block() }

    ScreenScaffold(
        title = thread?.title ?: "Conversation",
        subtitle = thread?.projectId?.let { pid -> projects.firstOrNull { it.id == pid }?.title?.let { "Project: $it" } },
        onBack = { nav.back() },
        actions = {
            IconButton(onClick = { menu = true }) { Icon(Icons.Filled.MoreVert, "More") }
            DropdownMenu(menu, { menu = false }) {
                DropdownMenuItem(text = { Text("Rename or link to project") }, onClick = { menu = false; renaming = true })
                DropdownMenuItem(text = { Text("Share conversation") }, onClick = {
                    menu = false
                    shareText(context, messages.filter { it.kind != MessageKind.ERROR }.joinToString("\n\n") { "${it.author.label}:\n${it.content}" }, thread?.title)
                })
                DropdownMenuItem(text = { Text("Delete conversation", color = SpaceColors.Error) }, onClick = { menu = false; deleting = true })
            }
        },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).imePadding(), horizontalAlignment = Alignment.CenterHorizontally) {
            LazyColumn(
                Modifier.weight(1f).fillMaxWidth(),
                state = listState,
                contentPadding = PaddingValues(12.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                if (items.isEmpty()) item {
                    EmptyState(Icons.Outlined.Lightbulb, "Brief the team", "Send to ChatGPT, Claude or both. When you send to both, their answers appear side by side so you can compare them.", Modifier.contentWidth())
                }
                items(items, key = { when (it) { is ThreadItem.Single -> "m${it.m.id}"; is ThreadItem.Compare -> "g${it.group}" } }) { item ->
                    Box(Modifier.contentWidth()) {
                        val actions = MessageActions(
                            busy = { key -> running.containsKey("thread-$threadId-$key") },
                            review = { m, a -> act("review-${m.id}-${a.name}", "${a.label} is reviewing") { app.collab.review(m, a) } },
                            improve = { m, a -> act("improve-${m.id}-${a.name}", "${a.label} is improving") { app.collab.improve(m, a) } },
                            approve = { m -> act("decide-${m.id}", "Saving decision") { app.collab.decide(m, true) } },
                            reject = { m -> rejectTarget = m },
                            undo = { m -> act("decide-${m.id}", "Saving") { app.collab.undoDecision(m) } },
                            retry = { m -> act("retry-${m.id}", "${m.author.label} is answering") { app.collab.retry(m) } },
                            delete = { m -> act("delete-${m.id}", "Deleting") { app.collab.deleteMessage(m) } },
                            save = { m -> saveTarget = m },
                            narrate = { m -> app.narrationHandoff.value = m.content; nav.to(MediaLabRoute(0)) },
                        )
                        when (item) {
                            is ThreadItem.Single -> MessageCard(item.m, actions, conn.signedIn)
                            is ThreadItem.Compare -> CompareCard(item.ms, actions, conn.signedIn)
                        }
                    }
                }
                if (waiting.isNotEmpty()) item {
                    Row(Modifier.contentWidth().fillMaxWidth().padding(8.dp), verticalAlignment = Alignment.CenterVertically) {
                        CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp, color = SpaceColors.Cyan)
                        Spacer(Modifier.width(10.dp))
                        Muted(waiting.distinct().joinToString(" · ") + "… long answers can take a minute or two.")
                    }
                }
            }
            // Composer
            Column(
                Modifier.contentWidth().fillMaxWidth().padding(horizontal = 12.dp, vertical = 8.dp)
                    .clip(RoundedCornerShape(20.dp)).background(SpaceColors.Navy.copy(alpha = 0.92f))
                    .border(1.dp, SpaceColors.Outline, RoundedCornerShape(20.dp)).padding(10.dp),
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    ChoiceChips(listOf("ChatGPT", "Claude", "Both", "Note"), target, { it }, { target = it }, Modifier.weight(1f))
                }
                Row(verticalAlignment = Alignment.Bottom) {
                    Box {
                        IconButton(onClick = { templateMenu = true }) { Icon(Icons.Outlined.Lightbulb, "Prompt templates", tint = SpaceColors.TextMuted) }
                        DropdownMenu(templateMenu, { templateMenu = false }) {
                            templates.forEach { (name, t) -> DropdownMenuItem(text = { Text(name) }, onClick = { templateMenu = false; text = t + text }) }
                        }
                    }
                    IconButton(onClick = { attach = true }) { Icon(Icons.Outlined.AttachFile, "Share a saved document", tint = SpaceColors.TextMuted) }
                    OutlinedTextField(
                        value = text, onValueChange = { text = it }, modifier = Modifier.weight(1f),
                        placeholder = { Text(if (target == "Note") "Add a note to the log (not sent to AI)" else "Message ${if (target == "Both") "ChatGPT and Claude" else target}", color = SpaceColors.TextFaint) },
                        maxLines = 8,
                    )
                    val canSend = text.isNotBlank() && (target == "Note" || conn.signedIn)
                    IconButton(
                        enabled = canSend,
                        onClick = {
                            val msg = text.trim()
                            text = ""
                            if (target == "Note") {
                                act("note", "Saving note") { app.collab.addNote(threadId, "Owner note: $msg") }
                            } else {
                                val agents = when (target) { "ChatGPT" -> setOf(Agent.CHATGPT); "Claude" -> setOf(Agent.CLAUDE); else -> setOf(Agent.CHATGPT, Agent.CLAUDE) }
                                act("send-${System.currentTimeMillis()}", agents.joinToString(" and ") { it.label } + " ${if (agents.size > 1) "are" else "is"} writing") { app.collab.send(threadId, msg, agents) }
                            }
                        },
                    ) { Icon(Icons.AutoMirrored.Filled.Send, "Send", tint = if (canSend) SpaceColors.Cyan else SpaceColors.TextFaint) }
                }
                if (text.isNotBlank()) Muted("${TextTools.wordCount(text)} words")
            }
        }
    }

    if (renaming) thread?.let { t ->
        var title by rememberSaveable { mutableStateOf(t.title) }
        var project by remember { mutableStateOf(projects.firstOrNull { it.id == t.projectId }) }
        AlertDialog(
            onDismissRequest = { renaming = false },
            title = { Text("Conversation details") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Field(title, { title = it }, "Title")
                    Dropdown("Project", listOf<ProjectEntity?>(null) + projects, project, { it?.title ?: "No project" }, { project = it })
                }
            },
            confirmButton = { TextButton(onClick = { renaming = false; act("rename", "Saving") { app.collab.renameThread(t, title.ifBlank { t.title }, project?.id) } }) { Text("Save") } },
            dismissButton = { TextButton(onClick = { renaming = false }) { Text("Cancel") } },
            containerColor = SpaceColors.SurfaceHigh,
        )
    }
    if (deleting) thread?.let { t ->
        ConfirmDialog("Delete conversation?", "This deletes \"${t.title}\" and all its messages from this phone.", "Delete", onConfirm = {
            app.work.launch("delete-thread-$threadId") { app.collab.deleteThread(t) }
            nav.back()
        }, onDismiss = { deleting = false }, destructive = true)
    }
    if (attach) {
        AlertDialog(
            onDismissRequest = { attach = false },
            title = { Text("Share a saved document") },
            text = {
                if (documents.isEmpty()) Muted("No saved documents yet. Save scripts or AI answers to a project first.")
                else LazyColumn(Modifier.height(360.dp)) {
                    items(documents, key = { it.id }) { d ->
                        Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(8.dp)).clickableRow {
                            text = (text + "\n\n--- ${d.kind.label}: ${d.title} ---\n${d.body}").trim()
                            attach = false
                        }.padding(8.dp)) {
                            Text(d.title, style = MaterialTheme.typography.bodyMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Muted("${d.kind.label} · ${d.author.label} · ${TextTools.wordCount(d.body)} words")
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { attach = false }) { Text("Close") } },
            containerColor = SpaceColors.SurfaceHigh,
        )
    }
    saveTarget?.let { m ->
        SaveDocumentDialog(m, projects, thread?.projectId, onDismiss = { saveTarget = null }) { pid, kind, title ->
            app.work.launch("save-doc-${m.id}", success = "Saved to documents") { app.collab.saveAsDocument(m, pid, kind, title) }
        }
    }
    rejectTarget?.let { m ->
        TextInputDialog(
            "Reject this suggestion?", "Reason (optional, shared with both AIs)", confirm = "Reject", singleLine = false, allowEmpty = true,
            message = "The rejection is logged so ChatGPT and Claude take it into account.",
            onConfirm = { reason -> act("decide-${m.id}", "Saving decision") { app.collab.decide(m, false, reason) } },
            onDismiss = { rejectTarget = null },
        )
    }
}

private fun Modifier.clickableRow(onClick: () -> Unit) = this.clickable(onClick = onClick)

private class MessageActions(
    val busy: (String) -> Boolean,
    val review: (MessageEntity, Agent) -> Unit,
    val improve: (MessageEntity, Agent) -> Unit,
    val approve: (MessageEntity) -> Unit,
    val reject: (MessageEntity) -> Unit,
    val undo: (MessageEntity) -> Unit,
    val retry: (MessageEntity) -> Unit,
    val delete: (MessageEntity) -> Unit,
    val save: (MessageEntity) -> Unit,
    val narrate: (MessageEntity) -> Unit,
)

private fun kindLabel(m: MessageEntity) = when (m.kind) {
    MessageKind.REVIEW -> "Review"
    MessageKind.IMPROVEMENT -> "Improved version"
    MessageKind.ERROR -> "Couldn't answer"
    else -> null
}

@Composable
private fun MessageCard(m: MessageEntity, a: MessageActions, online: Boolean, compact: Boolean = false) {
    val context = LocalContext.current
    val app = LocalApp.current
    if (m.author == Agent.SYSTEM) {
        val decision = m.kind == MessageKind.DECISION
        Row(Modifier.fillMaxWidth().padding(horizontal = 12.dp), horizontalArrangement = Arrangement.Center) {
            Text(
                m.content, style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.Center,
                color = if (decision) SpaceColors.Text else SpaceColors.TextMuted,
                modifier = Modifier.clip(RoundedCornerShape(12.dp)).background(if (decision) SpaceColors.Success.copy(alpha = 0.12f) else SpaceColors.SurfaceHigh.copy(alpha = 0.6f)).padding(horizontal = 10.dp, vertical = 6.dp),
            )
        }
        return
    }
    var expanded by rememberSaveable(m.id) { mutableStateOf(m.content.length < 2200) }
    var more by remember { mutableStateOf(false) }
    val isOwner = m.author == Agent.OWNER
    SpaceCard(accent = if (m.kind == MessageKind.ERROR) SpaceColors.Error else m.author.color.copy(alpha = 0.7f), padding = 12.dp) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            if (!compact) { AgentAvatar(m.author, 26.dp); Spacer(Modifier.width(8.dp)) }
            Column(Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(m.author.label, style = MaterialTheme.typography.labelLarge)
                    kindLabel(m)?.let { Spacer(Modifier.width(6.dp)); Muted("· $it") }
                }
                Muted(listOfNotNull(formatDateTime(m.createdAt), m.model).joinToString(" · "), maxLines = 1)
            }
            when (m.review) {
                ReviewState.PENDING -> Pill("Awaiting review", SpaceColors.Claude)
                ReviewState.APPROVED -> Pill("Approved", SpaceColors.Success, icon = Icons.Filled.Check)
                ReviewState.REJECTED -> Pill("Rejected", SpaceColors.Error, icon = Icons.Filled.Close)
                ReviewState.NONE -> Unit
            }
            Box {
                IconButton(onClick = { more = true }) { Icon(Icons.Filled.MoreVert, "Message options", tint = SpaceColors.TextMuted) }
                DropdownMenu(more, { more = false }) {
                    DropdownMenuItem(text = { Text("Copy") }, onClick = { more = false; copyToClipboard(context, m.content); app.work.message("Copied") })
                    DropdownMenuItem(text = { Text("Share") }, onClick = { more = false; shareText(context, m.content) })
                    if (m.kind != MessageKind.ERROR) {
                        DropdownMenuItem(text = { Text("Save to documents") }, onClick = { more = false; a.save(m) })
                        DropdownMenuItem(text = { Text("Turn into narration") }, onClick = { more = false; a.narrate(m) })
                        if (isOwner) for (ai in Agent.ais) DropdownMenuItem(text = { Text("Ask ${ai.label} to review") }, enabled = online, onClick = { more = false; a.review(m, ai) })
                        if (isOwner) for (ai in Agent.ais) DropdownMenuItem(text = { Text("Ask ${ai.label} to improve") }, enabled = online, onClick = { more = false; a.improve(m, ai) })
                        if (m.review == ReviewState.APPROVED || m.review == ReviewState.REJECTED) DropdownMenuItem(text = { Text("Undo decision") }, onClick = { more = false; a.undo(m) })
                    }
                    DropdownMenuItem(text = { Text("Delete", color = SpaceColors.Error) }, onClick = { more = false; a.delete(m) })
                }
            }
        }
        Spacer(Modifier.height(6.dp))
        if (m.kind == MessageKind.ERROR) {
            Text(m.content, style = MaterialTheme.typography.bodyMedium)
        } else if (expanded) {
            MarkdownText(m.content)
        } else {
            MarkdownText(m.content.take(1600) + "…")
        }
        if (m.content.length >= 2200) TextButton(onClick = { expanded = !expanded }) { Text(if (expanded) "Show less" else "Show all (${TextTools.wordCount(m.content)} words)") }
        if (m.author.isAi) {
            Spacer(Modifier.height(6.dp))
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                if (m.kind == MessageKind.ERROR) {
                    SmallAction("Retry", Icons.Filled.Refresh, a.busy("retry-${m.id}"), online) { a.retry(m) }
                } else {
                    if (m.review == ReviewState.PENDING) {
                        SmallAction("Approve", Icons.Filled.Check, a.busy("decide-${m.id}"), true, SpaceColors.Success) { a.approve(m) }
                        SmallAction("Reject", Icons.Filled.Close, false, true, SpaceColors.Error) { a.reject(m) }
                    }
                    val other = m.author.other()
                    if (m.kind == MessageKind.REVIEW) {
                        // A review: have the original author (the other AI) apply it.
                        SmallAction("${other.label}: apply this review", Icons.Filled.AutoFixHigh, a.busy("improve-${m.id}-${other.name}"), online, other.color) { a.improve(m, other) }
                    } else {
                        SmallAction("${other.label}: review", Icons.Filled.RateReview, a.busy("review-${m.id}-${other.name}"), online, other.color) { a.review(m, other) }
                        SmallAction("${other.label}: improve", Icons.Filled.AutoFixHigh, a.busy("improve-${m.id}-${other.name}"), online, other.color) { a.improve(m, other) }
                        SmallAction("${m.author.label}: revise", Icons.Filled.AutoFixHigh, a.busy("improve-${m.id}-${m.author.name}"), online, m.author.color) { a.improve(m, m.author) }
                    }
                }
            }
            if (m.outputTokens > 0) Muted("${m.inputTokens + m.outputTokens} tokens")
        }
    }
}

@Composable
private fun SmallAction(text: String, icon: androidx.compose.ui.graphics.vector.ImageVector, busy: Boolean, enabled: Boolean, color: androidx.compose.ui.graphics.Color = SpaceColors.Cyan, onClick: () -> Unit) {
    com.spacetoscale.creatorteam.ui.components.BusyButton(
        text, busy, onClick, enabled = enabled, icon = icon,
        style = com.spacetoscale.creatorteam.ui.components.BtnStyle.OUTLINED, color = color,
    )
}

/** ChatGPT's and Claude's answers to the same prompt: side by side on wide screens, switchable on phones. */
@Composable
private fun CompareCard(ms: List<MessageEntity>, a: MessageActions, online: Boolean) {
    BoxWithConstraints(Modifier.fillMaxWidth()) {
        if (maxWidth >= 720.dp) {
            Column {
                CompareHeader(ms)
                Spacer(Modifier.height(6.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    ms.forEach { m -> Box(Modifier.weight(1f)) { MessageCard(m, a, online, compact = true) } }
                }
            }
        } else {
            var index by rememberSaveable(ms.first().compareGroup) { mutableIntStateOf(0) }
            Column {
                CompareHeader(ms)
                Spacer(Modifier.height(6.dp))
                SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                    ms.forEachIndexed { i, m ->
                        SegmentedButton(
                            selected = index == i, onClick = { index = i },
                            shape = SegmentedButtonDefaults.itemShape(i, ms.size),
                            label = { Text(m.author.label) },
                        )
                    }
                }
                Spacer(Modifier.height(6.dp))
                MessageCard(ms[index.coerceIn(0, ms.lastIndex)], a, online)
            }
        }
    }
}

@Composable
private fun CompareHeader(ms: List<MessageEntity>) {
    val ok = ms.filter { it.kind != MessageKind.ERROR }
    Muted(
        "Compare answers · " + ok.joinToString(" vs ") { "${it.author.label} ${TextTools.wordCount(it.content)} words" } +
            if (ok.size > 1) " · approve the one you prefer" else "",
    )
}

@Composable
fun SaveDocumentDialog(m: MessageEntity, projects: List<ProjectEntity>, defaultProject: Long?, onDismiss: () -> Unit, onSave: (Long?, DocKind, String) -> Unit) {
    var title by rememberSaveable { mutableStateOf(m.content.lineSequence().map { it.trim().trimStart('#', ' ', '*') }.firstOrNull { it.isNotBlank() }?.take(80) ?: "Saved answer") }
    var project by remember { mutableStateOf(projects.firstOrNull { it.id == defaultProject }) }
    var kind by remember { mutableStateOf(if (m.author.isAi) DocKind.AI_OUTPUT else DocKind.NOTES) }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Save to documents") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Field(title, { title = it }, "Title")
                Dropdown("Type", DocKind.entries.toList(), kind, { it.label }, { kind = it })
                Dropdown("Project", listOf<ProjectEntity?>(null) + projects, project, { it?.title ?: "No project" }, { project = it })
            }
        },
        confirmButton = { TextButton(onClick = { onSave(project?.id, kind, title.ifBlank { "Saved answer" }); onDismiss() }) { Text("Save") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
        containerColor = SpaceColors.SurfaceHigh,
    )
}
