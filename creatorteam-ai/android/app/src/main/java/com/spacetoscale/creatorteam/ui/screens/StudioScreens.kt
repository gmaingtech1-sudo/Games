package com.spacetoscale.creatorteam.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ArrowDownward
import androidx.compose.material.icons.filled.ArrowUpward
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Forum
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.Save
import androidx.compose.material.icons.outlined.Article
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Folder
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.Image
import androidx.compose.material.icons.outlined.Lightbulb
import androidx.compose.material.icons.outlined.Movie
import androidx.compose.material.icons.outlined.ViewTimeline
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.PrimaryScrollableTabRow
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.spacetoscale.creatorteam.data.db.ProductionEntity
import com.spacetoscale.creatorteam.data.db.SceneEntity
import com.spacetoscale.creatorteam.data.db.SectionEntity
import com.spacetoscale.creatorteam.domain.Agent
import com.spacetoscale.creatorteam.domain.Checklists
import com.spacetoscale.creatorteam.domain.ProductionFormat
import com.spacetoscale.creatorteam.domain.ReviewState
import com.spacetoscale.creatorteam.domain.StudioSection
import com.spacetoscale.creatorteam.domain.TextTools
import com.spacetoscale.creatorteam.domain.VideoLength
import com.spacetoscale.creatorteam.domain.VideoStyle
import com.spacetoscale.creatorteam.domain.duration
import com.spacetoscale.creatorteam.ui.DocumentsRoute
import com.spacetoscale.creatorteam.ui.IdeasRoute
import com.spacetoscale.creatorteam.ui.LocalApp
import com.spacetoscale.creatorteam.ui.LocalNav
import com.spacetoscale.creatorteam.ui.MediaLabRoute
import com.spacetoscale.creatorteam.ui.ProductionRoute
import com.spacetoscale.creatorteam.ui.ProjectRoute
import com.spacetoscale.creatorteam.ui.StudioRoute
import com.spacetoscale.creatorteam.ui.ThreadRoute
import com.spacetoscale.creatorteam.ui.ThumbnailsRoute
import com.spacetoscale.creatorteam.ui.components.AgentAvatar
import com.spacetoscale.creatorteam.ui.components.AgentButtons
import com.spacetoscale.creatorteam.ui.components.BtnStyle
import com.spacetoscale.creatorteam.ui.components.BusyButton
import com.spacetoscale.creatorteam.ui.components.ChoiceChips
import com.spacetoscale.creatorteam.ui.components.ConfirmDialog
import com.spacetoscale.creatorteam.ui.components.CopyShareRow
import com.spacetoscale.creatorteam.ui.components.Dropdown
import com.spacetoscale.creatorteam.ui.components.EmptyState
import com.spacetoscale.creatorteam.ui.components.Field
import com.spacetoscale.creatorteam.ui.components.InfoNote
import com.spacetoscale.creatorteam.ui.components.LabelValue
import com.spacetoscale.creatorteam.ui.components.MarkdownText
import com.spacetoscale.creatorteam.ui.components.Meter
import com.spacetoscale.creatorteam.ui.components.Muted
import com.spacetoscale.creatorteam.ui.components.Pill
import com.spacetoscale.creatorteam.ui.components.ScreenScaffold
import com.spacetoscale.creatorteam.ui.components.SectionTitle
import com.spacetoscale.creatorteam.ui.components.SpaceCard
import com.spacetoscale.creatorteam.ui.components.contentWidth
import com.spacetoscale.creatorteam.ui.components.copyToClipboard
import com.spacetoscale.creatorteam.ui.components.relativeTime
import com.spacetoscale.creatorteam.ui.theme.SpaceColors

// ---------------------------------------------------------------------------
// Create hub

@Composable
fun CreateScreen() {
    val app = LocalApp.current
    val nav = LocalNav.current
    val productions by remember { app.studio.observeProductions() }.collectAsStateWithLifecycle(emptyList())
    val projects by remember { app.projects.observeProjects() }.collectAsStateWithLifecycle(emptyList())
    ScreenScaffold(title = "Create", subtitle = "Studio, thumbnails, voice and media") { padding ->
        LazyColumn(
            Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(16.dp, 8.dp, 16.dp, 32.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp), horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            item {
                BoxWithConstraints(Modifier.contentWidth()) {
                    val cols = if (maxWidth >= 600.dp) 3 else 2
                    val tiles = listOf(
                        HubTile("Video studio", "Scripts, storyboards and production plans", Icons.Outlined.Movie) { nav.to(StudioRoute) },
                        HubTile("Thumbnails", "1280×720 editor with space templates", Icons.Outlined.Image) { nav.to(ThumbnailsRoute) },
                        HubTile("Voice & media", "Narration, music, images and video", Icons.Outlined.GraphicEq) { nav.to(MediaLabRoute(0)) },
                        HubTile("Ideas", "Video ideas from the team", Icons.Outlined.Lightbulb) { nav.to(IdeasRoute) },
                        HubTile("Documents", "Saved scripts and AI work", Icons.Outlined.Article) { nav.to(DocumentsRoute) },
                        HubTile("Storyboards", "Scene-by-scene plans", Icons.Outlined.ViewTimeline) { nav.to(StudioRoute) },
                    )
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        tiles.chunked(cols).forEach { row ->
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                row.forEach { t ->
                                    SpaceCard(Modifier.weight(1f), onClick = t.onClick) {
                                        Icon(t.icon, null, tint = SpaceColors.Cyan, modifier = Modifier.size(28.dp))
                                        Spacer(Modifier.height(8.dp))
                                        Text(t.title, style = MaterialTheme.typography.titleSmall)
                                        Muted(t.body, maxLines = 2)
                                    }
                                }
                                repeat(cols - row.size) { Spacer(Modifier.weight(1f)) }
                            }
                        }
                    }
                }
            }
            if (productions.isNotEmpty()) item {
                Column(Modifier.contentWidth(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    SectionTitle("Continue a production")
                    productions.take(4).forEach { p ->
                        SpaceCard(onClick = { nav.to(ProductionRoute(p.id)) }, padding = 12.dp) {
                            Text(projects.firstOrNull { it.id == p.projectId }?.title ?: "Production", style = MaterialTheme.typography.titleSmall)
                            Muted("${p.format.label} · ${p.style.label} · ${p.length.label} · ${relativeTime(p.updatedAt)}")
                        }
                    }
                }
            }
        }
    }
}

private class HubTile(val title: String, val body: String, val icon: ImageVector, val onClick: () -> Unit)

// ---------------------------------------------------------------------------
// Studio list

@Composable
fun StudioScreen() {
    val app = LocalApp.current
    val nav = LocalNav.current
    val productions by remember { app.studio.observeProductions() }.collectAsStateWithLifecycle(emptyList())
    val projects by remember { app.projects.observeProjects() }.collectAsStateWithLifecycle(emptyList())
    var creating by rememberSaveable { mutableStateOf(false) }
    ScreenScaffold(
        title = "Video production studio", onBack = { nav.back() },
        floatingActionButton = { ExtendedFloatingActionButton(onClick = { creating = true }, icon = { Icon(Icons.Filled.Add, null) }, text = { Text("New production") }, containerColor = SpaceColors.Blue) },
    ) { padding ->
        LazyColumn(
            Modifier.fillMaxSize().padding(padding), contentPadding = PaddingValues(16.dp, 8.dp, 16.dp, 96.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp), horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            item {
                InfoNote(
                    "Plan a documentary or YouTube video from brief to edit: script, narration, intro and outro, titles, description, music, visuals and footage, editing instructions, a scene-by-scene storyboard and a production checklist. " +
                        "ChatGPT and Claude can draft and review each part; you approve.",
                    Modifier.contentWidth(),
                )
            }
            if (productions.isEmpty()) item { EmptyState(Icons.Outlined.Movie, "No productions yet", "Start one for your next video.", Modifier.contentWidth()) }
            items(productions, key = { it.id }) { p ->
                SpaceCard(Modifier.contentWidth(), onClick = { nav.to(ProductionRoute(p.id)) }) {
                    Text(projects.firstOrNull { it.id == p.projectId }?.title ?: "Production", style = MaterialTheme.typography.titleSmall)
                    if (p.topic.isNotBlank()) Muted(p.topic, maxLines = 2)
                    Muted("${p.format.label} · ${p.style.label} · ${p.length.label} · updated ${relativeTime(p.updatedAt)}")
                }
            }
        }
    }
    if (creating) NewProductionDialog(onDismiss = { creating = false }) { title, p ->
        app.work.launch("prod-new", onSuccess = { id: Long -> nav.to(ProductionRoute(id)) }) { app.studio.create(null, title, p) }
    }
}

@Composable
private fun NewProductionDialog(onDismiss: () -> Unit, onCreate: (String, ProductionEntity) -> Unit) {
    var title by rememberSaveable { mutableStateOf("") }
    var topic by rememberSaveable { mutableStateOf("") }
    var format by remember { mutableStateOf(ProductionFormat.DOCUMENTARY) }
    var style by remember { mutableStateOf(VideoStyle.CINEMATIC_DOCUMENTARY) }
    var length by remember { mutableStateOf(VideoLength.TEN_TO_TWENTY) }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("New production") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Field(title, { title = it }, "Working title")
                Field(topic, { topic = it }, "Topic and angle", singleLine = false, minLines = 2)
                Dropdown("Format", ProductionFormat.entries.toList(), format, { it.label }, { format = it })
                Dropdown("Style", VideoStyle.entries.toList(), style, { it.label }, { style = it })
                Dropdown("Length", VideoLength.entries.toList(), length, { it.label }, { length = it })
                Muted("Target: about ${duration(length.targetSeconds)} · ${length.targetWords} words of narration · ${length.sceneCount} scenes")
            }
        },
        confirmButton = {
            TextButton(enabled = title.isNotBlank(), onClick = {
                onCreate(title.trim(), ProductionEntity(projectId = 0, format = format, topic = topic.trim(), style = style, length = length))
                onDismiss()
            }) { Text("Create") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
        containerColor = SpaceColors.SurfaceHigh,
    )
}

// ---------------------------------------------------------------------------
// One production

private val productionTabs = listOf("Brief", "Writing", "Storyboard", "Checklist")

@Composable
fun ProductionScreen(id: Long) {
    val app = LocalApp.current
    val nav = LocalNav.current
    val production by remember(id) { app.studio.observeProduction(id) }.collectAsStateWithLifecycle(null)
    val projects by remember { app.projects.observeProjects() }.collectAsStateWithLifecycle(emptyList())
    var tab by rememberSaveable { mutableIntStateOf(0) }
    val p = production
    val project = projects.firstOrNull { it.id == p?.projectId }
    ScreenScaffold(
        title = project?.title ?: "Production",
        subtitle = p?.let { "${it.format.label} · ${it.style.label} · ${it.length.label}" },
        onBack = { nav.back() },
        actions = {
            if (p != null) {
                IconButton(onClick = { nav.to(ProjectRoute(p.projectId)) }) { Icon(Icons.Outlined.Folder, "Open project") }
                IconButton(onClick = {
                    app.work.launch("prod-thread-$id", onSuccess = { tid: Long -> nav.to(ThreadRoute(tid)) }) { app.collab.projectThread(p.projectId, "Studio — ${project?.title ?: ""}") }
                }) { Icon(Icons.Filled.Forum, "Team conversation") }
            }
        },
    ) { padding ->
        if (p == null) return@ScreenScaffold
        Column(Modifier.fillMaxSize().padding(padding), horizontalAlignment = Alignment.CenterHorizontally) {
            PrimaryScrollableTabRow(selectedTabIndex = tab, containerColor = Color.Transparent, edgePadding = 0.dp, modifier = Modifier.contentWidth()) {
                productionTabs.forEachIndexed { i, t -> Tab(selected = tab == i, onClick = { tab = i }, text = { Text(t, maxLines = 1, softWrap = false) }) }
            }
            Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Column(Modifier.contentWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    when (tab) {
                        0 -> BriefTab(p)
                        1 -> WritingTab(p)
                        2 -> StoryboardTab(p)
                        else -> {
                            val items by remember(p.id) { app.studio.observeChecklist(p.id) }.collectAsStateWithLifecycle(emptyList())
                            ChecklistView(items, "Production checklist",
                                onToggle = { app.work.launch("pchk-${it.id}") { app.studio.toggleChecklist(it) } },
                                onReset = { app.work.launch("pchk-reset") { app.db.checklists().reset(Checklists.PRODUCTION, p.id) } })
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun BriefTab(p: ProductionEntity) {
    val app = LocalApp.current
    var topic by rememberSaveable(p.id) { mutableStateOf(p.topic) }
    var audience by rememberSaveable(p.id) { mutableStateOf(p.audience) }
    var keyPoints by rememberSaveable(p.id) { mutableStateOf(p.keyPoints) }
    var tone by rememberSaveable(p.id) { mutableStateOf(p.tone) }
    var format by remember(p.id) { mutableStateOf(p.format) }
    var style by remember(p.id) { mutableStateOf(p.style) }
    var length by remember(p.id) { mutableStateOf(p.length) }
    SpaceCard {
        Text("Targets", style = MaterialTheme.typography.titleSmall)
        LabelValue("Running time", "about ${duration(length.targetSeconds)} (${length.label})")
        LabelValue("Narration", "about ${length.targetWords} words at 140 words a minute")
        LabelValue("Storyboard", "${length.sceneCount} scenes")
        if (length.isShort) Muted("Under a minute: this will be made as a vertical YouTube Short.")
    }
    Field(topic, { topic = it }, "Topic and angle", singleLine = false, minLines = 2)
    Field(audience, { audience = it }, "Audience (blank = channel default)", singleLine = false)
    Field(keyPoints, { keyPoints = it }, "Key points, facts and sources to include", singleLine = false, minLines = 3)
    Field(tone, { tone = it }, "Tone (blank = channel default)")
    Dropdown("Format", ProductionFormat.entries.toList(), format, { it.label }, { format = it })
    Dropdown("Style", VideoStyle.entries.toList(), style, { it.label }, { style = it })
    Dropdown("Length", VideoLength.entries.toList(), length, { it.label }, { length = it })
    Muted("Style: ${style.brief}.")
    BusyButton("Save brief", false, {
        app.work.launch("brief-save-${p.id}", success = "Brief saved") {
            app.studio.update(p.copy(topic = topic.trim(), audience = audience.trim(), keyPoints = keyPoints.trim(), tone = tone.trim(), format = format, style = style, length = length))
        }
    }, icon = Icons.Filled.Save)
}

@Composable
private fun WritingTab(p: ProductionEntity) {
    val app = LocalApp.current
    val nav = LocalNav.current
    val context = LocalContext.current
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val running by app.work.running.collectAsStateWithLifecycle()
    val results by app.work.results.collectAsStateWithLifecycle()
    val sections by remember(p.id) { app.studio.observeSections(p.id) }.collectAsStateWithLifecycle(emptyList())
    var section by rememberSaveable { mutableStateOf(StudioSection.SCRIPT) }
    val entity: SectionEntity? = sections.firstOrNull { it.section == section }
    var draft by rememberSaveable(section, entity?.updatedAt) { mutableStateOf(entity?.content ?: "") }
    var feedback by rememberSaveable(section) { mutableStateOf("") }
    val reviewKey = "review-${p.id}-${section.name}"
    val reviseKey = "revise-${p.id}-${section.name}"
    val review = results[reviewKey]
    val reviewBy = results["$reviewKey-by"]?.let { runCatching { Agent.valueOf(it) }.getOrNull() }
    val revision = results[reviseKey]
    val revisionBy = results["$reviseKey-by"]?.let { runCatching { Agent.valueOf(it) }.getOrNull() }
    val dirty = draft != (entity?.content ?: "")

    ChoiceChips(StudioSection.entries.toList(), section, { s -> s.label + if (sections.any { it.section == s && it.content.isNotBlank() }) " ✓" else "" }, { section = it })
    SpaceCard {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(section.label, style = MaterialTheme.typography.titleSmall)
                Muted(section.hint)
            }
            entity?.let { e ->
                if (e.content.isNotBlank()) Row(verticalAlignment = Alignment.CenterVertically) {
                    AgentAvatar(e.author, 22.dp)
                    Spacer(Modifier.width(6.dp))
                    when (e.review) {
                        ReviewState.PENDING -> Pill("Awaiting review", SpaceColors.Claude)
                        ReviewState.APPROVED -> Pill("Approved", SpaceColors.Success)
                        ReviewState.REJECTED -> Pill("Rejected", SpaceColors.Error)
                        ReviewState.NONE -> Unit
                    }
                }
            }
        }
        if (section == StudioSection.SCRIPT || section == StudioSection.NARRATION) {
            val words = TextTools.wordCount(draft)
            val secs = TextTools.spokenSeconds(draft)
            Spacer(Modifier.height(8.dp))
            Muted("$words words · about ${duration(secs)} spoken · target ${p.length.targetWords} words (${duration(p.length.targetSeconds)})")
            Spacer(Modifier.height(4.dp))
            Meter(if (p.length.targetWords == 0) 0f else words.toFloat() / p.length.targetWords, color = if (words > p.length.targetWords * 1.25) SpaceColors.Warning else SpaceColors.Cyan)
        }
    }
    AgentButtons("Write with", busy = { running.containsKey("gen-${p.id}-${section.name}-${it.name}") }, enabled = { conn.signedIn }, onClick = { a ->
        app.work.launch("gen-${p.id}-${section.name}-${a.name}", "${a.label} is writing the ${section.label.lowercase()}", success = "${a.label}'s ${section.label.lowercase()} draft is ready for your review.") {
            app.studio.generateSection(p.id, section, a)
        }
    })
    Field(draft, { draft = it }, section.label, singleLine = false, minLines = 8, maxLines = 400)
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        BusyButton("Save", false, { app.work.launch("sec-save", success = "Saved") { app.studio.saveSection(p.id, section, draft) } }, enabled = dirty, icon = Icons.Filled.Save)
        if (entity?.review == ReviewState.PENDING && !dirty) {
            BusyButton("Approve", false, { app.work.launch("sec-review") { app.studio.setSectionReview(p.id, section, ReviewState.APPROVED) } }, icon = Icons.Filled.Check, style = BtnStyle.OUTLINED, color = SpaceColors.Success)
            BusyButton("Reject", false, { app.work.launch("sec-review") { app.studio.setSectionReview(p.id, section, ReviewState.REJECTED) } }, icon = Icons.Filled.Close, style = BtnStyle.OUTLINED, color = SpaceColors.Error)
        }
        if (draft.isNotBlank()) {
            CopyShareRow(draft, section.label)
            BusyButton("Save to documents", false, { app.work.launch("sec-doc", success = "Saved to the project's documents") { app.studio.saveSection(p.id, section, draft); app.studio.saveToDocuments(p.id, section) } }, style = BtnStyle.TEXT)
        }
        if (draft.isNotBlank() && (section == StudioSection.SCRIPT || section == StudioSection.NARRATION || section == StudioSection.INTRO_OUTRO)) {
            BusyButton("Make narration audio", false, { app.narrationHandoff.value = draft; nav.to(MediaLabRoute(0)) }, icon = Icons.Filled.Mic, style = BtnStyle.TEXT)
        }
    }
    if (dirty) Muted("Unsaved changes. Save before asking the team to review, so they see this version.")

    if (entity?.content?.isNotBlank() == true) {
        SectionTitle("Review and improve")
        AgentButtons("Review by", busy = { running.containsKey("$reviewKey-${it.name}") }, enabled = { conn.signedIn && !dirty }, onClick = { a ->
            app.work.launch("$reviewKey-${a.name}", "${a.label} is reviewing", onSuccess = { text: String -> app.work.putResult(reviewKey, text); app.work.putResult("$reviewKey-by", a.name) }) {
                app.studio.reviewSection(p.id, section, a)
            }
        })
        if (review != null && reviewBy != null) {
            SpaceCard(accent = reviewBy.color) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    AgentAvatar(reviewBy, 22.dp); Spacer(Modifier.width(8.dp))
                    Text("${reviewBy.label}'s review", style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                    TextButton(onClick = { app.work.clearResult(reviewKey) }) { Text("Dismiss") }
                }
                MarkdownText(review)
            }
        }
        Field(feedback, { feedback = it }, "Your feedback for a revision (optional)", singleLine = false, placeholder = "e.g. Make the opening more dramatic and cut the history section by half")
        AgentButtons("Revise with", busy = { running.containsKey("$reviseKey-${it.name}") }, enabled = { conn.signedIn && !dirty && (feedback.isNotBlank() || review != null) }, onClick = { a ->
            val fb = listOfNotNull(review?.let { "Review from ${reviewBy?.label}:\n$it" }, feedback.takeIf { it.isNotBlank() }?.let { "Owner's notes: $it" }).joinToString("\n\n")
            val author = if (feedback.isNotBlank() && review == null) Agent.OWNER else reviewBy ?: Agent.OWNER
            app.work.launch("$reviseKey-${a.name}", "${a.label} is revising", onSuccess = { text: String -> app.work.putResult(reviseKey, text); app.work.putResult("$reviseKey-by", a.name) }) {
                app.studio.reviseSection(p.id, section, a, fb, author)
            }
        })
        if (feedback.isBlank() && review == null) Muted("Ask for a review or write feedback to enable revisions.")
        if (revision != null && revisionBy != null) {
            SpaceCard(accent = SpaceColors.Purple) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    AgentAvatar(revisionBy, 22.dp); Spacer(Modifier.width(8.dp))
                    Text("${revisionBy.label}'s revised ${section.label.lowercase()}", style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                }
                Muted("${TextTools.wordCount(revision)} words · replaces the current version only if you accept it")
                Spacer(Modifier.height(6.dp))
                MarkdownText(revision)
                Row {
                    TextButton(onClick = {
                        app.work.launch("sec-accept", success = "Revision accepted") {
                            app.studio.saveSection(p.id, section, revision, revisionBy, ReviewState.APPROVED)
                        }
                        app.work.clearResult(reviseKey); app.work.clearResult(reviewKey)
                    }) { Text("Accept revision") }
                    TextButton(onClick = { copyToClipboard(context, revision); app.work.message("Copied") }) { Text("Copy") }
                    TextButton(onClick = { app.work.clearResult(reviseKey) }) { Text("Discard", color = SpaceColors.TextMuted) }
                }
            }
        }
    }
}

@Composable
private fun StoryboardTab(p: ProductionEntity) {
    val app = LocalApp.current
    val context = LocalContext.current
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val running by app.work.running.collectAsStateWithLifecycle()
    val scenes by remember(p.id) { app.studio.observeScenes(p.id) }.collectAsStateWithLifecycle(emptyList())
    var editing by remember { mutableStateOf<SceneEntity?>(null) }
    var replaceWith by remember { mutableStateOf<Agent?>(null) }
    val total = scenes.sumOf { it.durationSec }
    SpaceCard {
        Text("Storyboard · ${scenes.size} scenes · ${duration(total)}", style = MaterialTheme.typography.titleSmall)
        Muted("Target ${p.length.sceneCount} scenes and about ${duration(p.length.targetSeconds)}. Scenes are planned from the script if there is one.")
        Spacer(Modifier.height(6.dp))
        Meter(if (p.length.targetSeconds == 0) 0f else total.toFloat() / p.length.targetSeconds)
    }
    AgentButtons("Storyboard by", busy = { running.containsKey("sb-${p.id}-${it.name}") }, enabled = { conn.signedIn }, onClick = { a ->
        if (scenes.isNotEmpty()) replaceWith = a
        else app.work.launch("sb-${p.id}-${a.name}", "${a.label} is storyboarding", success = "Storyboard ready") { app.studio.generateStoryboard(p.id, a) }
    })
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        BusyButton("Add scene", false, { app.work.launch("sb-add") { app.studio.addScene(p.id) } }, icon = Icons.Filled.Add, style = BtnStyle.TONAL)
        if (scenes.isNotEmpty()) {
            BusyButton("Narration from scenes", false, {
                app.work.launch("sb-narr", onSuccess = { t: String -> app.work.message(if (t.isBlank()) "No scene has narration yet." else "Narration section updated from the storyboard.") }) { app.studio.narrationFromScenes(p.id) }
            }, style = BtnStyle.TONAL)
            BusyButton("Copy chapters", false, { copyToClipboard(context, TextTools.chapters(scenes)); app.work.message("Chapters copied for your description") }, style = BtnStyle.TEXT)
            BusyButton("Save to documents", false, { app.work.launch("sb-doc", success = "Storyboard saved to documents") { app.studio.saveToDocuments(p.id, null) } }, style = BtnStyle.TEXT)
        }
    }
    if (scenes.isEmpty()) EmptyState(Icons.Outlined.ViewTimeline, "No scenes yet", "Let ChatGPT or Claude storyboard the script, or add scenes yourself.")
    var start = 0
    scenes.forEachIndexed { i, s ->
        val at = start
        start += s.durationSec
        SpaceCard(onClick = { editing = s }, padding = 12.dp) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("${i + 1}. ${s.title.ifBlank { "Scene ${i + 1}" }}", style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                Muted("${duration(at)} · ${s.durationSec}s")
                IconButton(onClick = { app.work.launch("sb-move") { app.studio.moveScene(s, -1) } }, enabled = i > 0) { Icon(Icons.Filled.ArrowUpward, "Move up", Modifier.size(18.dp)) }
                IconButton(onClick = { app.work.launch("sb-move") { app.studio.moveScene(s, 1) } }, enabled = i < scenes.lastIndex) { Icon(Icons.Filled.ArrowDownward, "Move down", Modifier.size(18.dp)) }
            }
            if (s.visuals.isNotBlank()) SceneLine("Visuals", s.visuals)
            if (s.narration.isNotBlank()) SceneLine("Narration", s.narration)
            if (s.onScreenText.isNotBlank()) SceneLine("On screen", s.onScreenText)
            if (s.audio.isNotBlank()) SceneLine("Music & sound", s.audio)
            if (s.footage.isNotBlank()) SceneLine("Footage", s.footage)
            if (s.notes.isNotBlank()) SceneLine("Editing", s.notes)
        }
    }
    editing?.let { s -> SceneDialog(s, onDismiss = { editing = null }) }
    replaceWith?.let { a ->
        ConfirmDialog("Replace the storyboard?", "${a.label} will write a new storyboard that replaces the ${scenes.size} scenes you have.", "Replace", onConfirm = {
            app.work.launch("sb-${p.id}-${a.name}", "${a.label} is storyboarding", success = "Storyboard ready") { app.studio.generateStoryboard(p.id, a) }
        }, onDismiss = { replaceWith = null })
    }
}

@Composable
private fun SceneLine(label: String, text: String) {
    Spacer(Modifier.height(4.dp))
    Text(label, style = MaterialTheme.typography.labelMedium, color = SpaceColors.Cyan)
    Text(text, style = MaterialTheme.typography.bodySmall, color = SpaceColors.Text)
}

@Composable
private fun SceneDialog(s: SceneEntity, onDismiss: () -> Unit) {
    val app = LocalApp.current
    var title by rememberSaveable { mutableStateOf(s.title) }
    var secs by rememberSaveable { mutableStateOf(s.durationSec.toString()) }
    var visuals by rememberSaveable { mutableStateOf(s.visuals) }
    var narration by rememberSaveable { mutableStateOf(s.narration) }
    var onScreen by rememberSaveable { mutableStateOf(s.onScreenText) }
    var audio by rememberSaveable { mutableStateOf(s.audio) }
    var footage by rememberSaveable { mutableStateOf(s.footage) }
    var notes by rememberSaveable { mutableStateOf(s.notes) }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Scene") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Field(title, { title = it }, "Title")
                Field(secs, { secs = it.filter(Char::isDigit) }, "Duration (seconds)", number = true)
                Field(visuals, { visuals = it }, "Visuals", singleLine = false)
                Field(narration, { narration = it }, "Narration", singleLine = false, supporting = "${TextTools.wordCount(narration)} words · about ${TextTools.spokenSeconds(narration)}s spoken")
                Field(onScreen, { onScreen = it }, "On-screen text", singleLine = false)
                Field(audio, { audio = it }, "Music & sound", singleLine = false)
                Field(footage, { footage = it }, "Footage source / search terms", singleLine = false)
                Field(notes, { notes = it }, "Editing notes", singleLine = false)
                TextButton(onClick = { app.work.launch("sb-del") { app.studio.deleteScene(s) }; onDismiss() }) {
                    Icon(Icons.Filled.Delete, null, tint = SpaceColors.Error); Spacer(Modifier.width(6.dp)); Text("Delete scene", color = SpaceColors.Error)
                }
            }
        },
        confirmButton = {
            TextButton(onClick = {
                val u = s.copy(title = title.trim(), durationSec = secs.toIntOrNull()?.coerceIn(1, 3600) ?: s.durationSec, visuals = visuals.trim(), narration = narration.trim(),
                    onScreenText = onScreen.trim(), audio = audio.trim(), footage = footage.trim(), notes = notes.trim())
                app.work.launch("sb-save") { app.studio.saveScene(u) }
                onDismiss()
            }) { Text("Save") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
        containerColor = SpaceColors.SurfaceHigh,
    )
}
