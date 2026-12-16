package com.spacetoscale.creatorteam.ui.screens

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.material.icons.automirrored.filled.OpenInNew
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CloudDownload
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Upload
import androidx.compose.material.icons.outlined.Analytics
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Image
import androidx.compose.material.icons.outlined.Label
import androidx.compose.material.icons.outlined.Checklist
import androidx.compose.material.icons.outlined.Title
import androidx.compose.material.icons.outlined.VideoLibrary
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.PrimaryTabRow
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.spacetoscale.creatorteam.data.db.DocumentEntity
import com.spacetoscale.creatorteam.data.db.ProjectEntity
import com.spacetoscale.creatorteam.data.db.VideoMetricEntity
import com.spacetoscale.creatorteam.data.remote.RetentionResponse
import com.spacetoscale.creatorteam.data.settings.AppSettings
import com.spacetoscale.creatorteam.domain.Agent
import com.spacetoscale.creatorteam.domain.Checklists
import com.spacetoscale.creatorteam.domain.CsvImporter
import com.spacetoscale.creatorteam.domain.DocKind
import com.spacetoscale.creatorteam.domain.MetricSource
import com.spacetoscale.creatorteam.domain.PerformanceAnalyzer
import com.spacetoscale.creatorteam.domain.Prompts
import com.spacetoscale.creatorteam.domain.Rating
import com.spacetoscale.creatorteam.domain.TextTools
import com.spacetoscale.creatorteam.domain.compact
import com.spacetoscale.creatorteam.domain.duration
import com.spacetoscale.creatorteam.domain.grouped
import com.spacetoscale.creatorteam.domain.num1
import com.spacetoscale.creatorteam.domain.pct
import com.spacetoscale.creatorteam.thumbnail.ThumbDoc
import com.spacetoscale.creatorteam.ui.ChannelRoute
import com.spacetoscale.creatorteam.ui.LocalApp
import com.spacetoscale.creatorteam.ui.LocalNav
import com.spacetoscale.creatorteam.ui.MetricRoute
import com.spacetoscale.creatorteam.ui.SettingsRoute
import com.spacetoscale.creatorteam.ui.SetupGuideRoute
import com.spacetoscale.creatorteam.ui.ThumbnailEditorRoute
import com.spacetoscale.creatorteam.ui.ToolRoute
import com.spacetoscale.creatorteam.ui.UiMessage
import com.spacetoscale.creatorteam.ui.VideoRoute
import com.spacetoscale.creatorteam.ui.components.AgentButtons
import com.spacetoscale.creatorteam.ui.components.BarList
import com.spacetoscale.creatorteam.ui.components.BtnStyle
import com.spacetoscale.creatorteam.ui.components.BusyButton
import com.spacetoscale.creatorteam.ui.components.ChartCard
import com.spacetoscale.creatorteam.ui.components.ChartColors
import com.spacetoscale.creatorteam.ui.components.ChartPoint
import com.spacetoscale.creatorteam.ui.components.ChoiceChips
import com.spacetoscale.creatorteam.ui.components.ColumnChart
import com.spacetoscale.creatorteam.ui.components.ConfirmDialog
import com.spacetoscale.creatorteam.ui.components.CopyShareRow
import com.spacetoscale.creatorteam.ui.components.Dropdown
import com.spacetoscale.creatorteam.ui.components.EmptyState
import com.spacetoscale.creatorteam.ui.components.ErrorNote
import com.spacetoscale.creatorteam.ui.components.Field
import com.spacetoscale.creatorteam.ui.components.InfoNote
import com.spacetoscale.creatorteam.ui.components.LabelValue
import com.spacetoscale.creatorteam.ui.components.LineChart
import com.spacetoscale.creatorteam.ui.components.MarkdownText
import com.spacetoscale.creatorteam.ui.components.Meter
import com.spacetoscale.creatorteam.ui.components.Muted
import com.spacetoscale.creatorteam.ui.components.NeedsSetupCard
import com.spacetoscale.creatorteam.ui.components.Pill
import com.spacetoscale.creatorteam.ui.components.RemoteImage
import com.spacetoscale.creatorteam.ui.components.ScreenScaffold
import com.spacetoscale.creatorteam.ui.components.SectionTitle
import com.spacetoscale.creatorteam.ui.components.SpaceCard
import com.spacetoscale.creatorteam.ui.components.contentWidth
import com.spacetoscale.creatorteam.ui.components.formatDate
import com.spacetoscale.creatorteam.ui.components.openUrl
import com.spacetoscale.creatorteam.ui.components.relativeTime
import com.spacetoscale.creatorteam.ui.components.shareText
import com.spacetoscale.creatorteam.ui.connectYouTube
import com.spacetoscale.creatorteam.ui.startAiThread
import com.spacetoscale.creatorteam.ui.theme.SpaceColors
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

private val shortDay = DateTimeFormatter.ofPattern("d MMM", Locale.UK)
private fun dayLabel(iso: String) = runCatching { LocalDate.parse(iso).format(shortDay) }.getOrDefault(iso)
private fun isoToMillis(iso: String?) = iso?.let { runCatching { Instant.parse(it).toEpochMilli() }.getOrNull() }

private val channelTabs = listOf("Growth", "Videos", "Analyser", "Tools")

@Composable
fun ChannelScreen(initialTab: Int) {
    val app = LocalApp.current
    val nav = LocalNav.current
    var tab by rememberSaveable { mutableIntStateOf(initialTab) }
    val settings by app.settings.settings.collectAsStateWithLifecycle(AppSettings())
    ScreenScaffold(title = "Growth centre", subtitle = settings.channelName) { padding ->
        Column(Modifier.fillMaxSize().padding(padding), horizontalAlignment = Alignment.CenterHorizontally) {
            PrimaryTabRow(selectedTabIndex = tab, containerColor = Color.Transparent, modifier = Modifier.contentWidth()) {
                channelTabs.forEachIndexed { i, t -> Tab(selected = tab == i, onClick = { tab = i }, text = { Text(t, maxLines = 1, softWrap = false) }) }
            }
            LazyColumn(
                Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp, 12.dp, 16.dp, 32.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp), horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                when (tab) {
                    0 -> item { GrowthTab() }
                    1 -> item { VideosTab() }
                    2 -> item { AnalyserTab() }
                    else -> item { ToolsTab() }
                }
            }
        }
    }
}

/** Shown when YouTube data isn't available yet, with the exact next step. */
@Composable
private fun YouTubeGate(): Boolean {
    val app = LocalApp.current
    val nav = LocalNav.current
    val context = LocalContext.current
    val conn by app.connection.state.collectAsStateWithLifecycle()
    when {
        !conn.signedIn -> NeedsSetupCard(
            "Connect your backend first",
            "YouTube data is fetched by your backend with Google's official YouTube Data and Analytics APIs. Connect the app to the backend in Settings.",
            button = "Open Settings", onClick = { nav.to(SettingsRoute) },
        )
        !conn.youtubeOauthReady -> NeedsSetupCard(
            "YouTube access awaiting setup",
            "Your backend needs a Google Cloud OAuth client (free): enable the YouTube Data API v3 and YouTube Analytics API, then add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to the backend.",
            onClick = { nav.to(SetupGuideRoute) },
        )
        !conn.youtubeConnected -> NeedsSetupCard(
            "Authorise YouTube",
            "Allow read-only access to your channel's statistics and analytics. You'll sign in with Google in a browser tab; the app never sees your password. You can revoke access any time.",
            button = "Connect YouTube", onClick = { connectYouTube(app, context, write = false) },
        )
        else -> return true
    }
    return false
}

@Composable
private fun GrowthTab() {
    val app = LocalApp.current
    val nav = LocalNav.current
    val settings by app.settings.settings.collectAsStateWithLifecycle(AppSettings())
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val running by app.work.running.collectAsStateWithLifecycle()
    var days by rememberSaveable { mutableIntStateOf(28) }
    val daily by remember(days) { app.channel.observeDaily(days) }.collectAsStateWithLifecycle(null)
    val top by remember(days) { app.channel.observeTop(days) }.collectAsStateWithLifecycle(null)
    val channel by remember { app.channel.observeChannel() }.collectAsStateWithLifecycle(null)
    val snapshots by remember { app.channel.observeSnapshots() }.collectAsStateWithLifecycle(emptyList())
    val metrics by remember { app.channel.observeMetrics() }.collectAsStateWithLifecycle(emptyList())
    val loading = running.containsKey("yt-growth-$days")

    fun refresh() = app.work.launch("yt-growth-$days", "Loading YouTube analytics") {
        runCatching { app.channel.refreshChannel() }
        app.channel.refreshDaily(days)
        app.channel.refreshTop(days)
    }
    LaunchedEffect(days, conn.youtubeConnected) {
        val stale = (daily?.fetchedAt ?: 0L) < System.currentTimeMillis() - 3 * 3600_000
        if (conn.youtubeConnected && stale) refresh()
    }

    Column(Modifier.contentWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        if (!YouTubeGate()) {
            InfoNote("No YouTube data is shown until you connect. In the meantime, use the Analyser tab to enter or import your numbers from YouTube Studio.")
            return@Column
        }
        Row(verticalAlignment = Alignment.CenterVertically) {
            ChoiceChips(listOf(7, 28, 90, 365), days, { "$it days" }, { days = it }, Modifier.weight(1f))
            IconButton(onClick = { refresh() }, enabled = !loading) { Icon(Icons.Filled.Refresh, "Refresh") }
        }
        val d = daily?.value
        if (d == null) {
            SpaceCard { Muted(if (loading) "Loading analytics from YouTube…" else "No analytics loaded yet. Tap refresh.") }
            return@Column
        }
        Muted("${dayLabel(d.startDate)} – ${dayLabel(d.endDate)} · updated ${relativeTime(daily!!.fetchedAt)}" + if (loading) " · refreshing…" else "")
        val rows = d.rows
        val views = rows.sumOf { it.views ?: 0.0 }
        val watchMin = rows.sumOf { it.watchMinutes ?: 0.0 }
        val gained = rows.sumOf { it.subscribersGained ?: 0.0 }
        val lost = rows.sumOf { it.subscribersLost ?: 0.0 }
        val avgDur = if (views > 0) rows.sumOf { (it.averageViewDurationSec ?: 0.0) * (it.views ?: 0.0) } / views else null
        val avgPct = if (views > 0) rows.sumOf { (it.averageViewPercentage ?: 0.0) * (it.views ?: 0.0) } / views else null
        val impressions = rows.sumOf { it.impressions ?: 0.0 }
        val ctr = if (d.reachAvailable && impressions > 0) rows.sumOf { (it.ctr ?: 0.0) * (it.impressions ?: 0.0) } / impressions else null
        TileGrid(
            listOf(
                Triple("Views", compact(views.toLong()), null),
                Triple("Watch time", "${compact((watchMin / 60).toLong())} h", null),
                Triple("Subscribers", (if (gained - lost >= 0) "+" else "") + grouped((gained - lost).toLong()), "${grouped(gained.toLong())} gained · ${grouped(lost.toLong())} lost"),
                Triple("Avg view duration", avgDur?.let { duration(it.toInt()) } ?: "—", null),
                Triple("Avg % viewed (retention)", avgPct?.let { pct(it) } ?: "—", null),
                Triple("Impressions CTR", ctr?.let { pct(it) } ?: "Not available", if (ctr == null) "YouTube didn't return impression data for this channel or period" else "${compact(impressions.toLong())} impressions"),
            ),
        )
        if (!d.reachAvailable && d.reachError != null) Muted("Impressions and CTR: ${d.reachError}")
        val viewPts = rows.map { ChartPoint(dayLabel(it.day), it.views ?: 0.0) }
        ChartCard("Views per day", viewPts, { grouped(it.toLong()) }, tableHeader = "Day" to "Views") {
            LineChart(viewPts, { "${grouped(it.toLong())} views" })
        }
        val watchPts = rows.map { ChartPoint(dayLabel(it.day), (it.watchMinutes ?: 0.0) / 60) }
        ChartCard("Watch time per day", watchPts, { "${num1(it)} h" }, tableHeader = "Day" to "Hours") {
            LineChart(watchPts, { "${num1(it)} hours" }, integer = false)
        }
        val subPts = rows.map { ChartPoint(dayLabel(it.day), (it.subscribersGained ?: 0.0) - (it.subscribersLost ?: 0.0)) }
        ChartCard("Net subscribers per day", subPts, { (if (it >= 0) "+" else "") + grouped(it.toLong()) }, subtitle = "Gained minus lost", tableHeader = "Day" to "Net") {
            ColumnChart(subPts, { (if (it >= 0) "+" else "") + "${grouped(it.toLong())} subscribers" })
        }
        if (d.reachAvailable) {
            val ctrPts = rows.filter { it.ctr != null }.map { ChartPoint(dayLabel(it.day), it.ctr!!) }
            if (ctrPts.size > 1) ChartCard("Impressions click-through rate", ctrPts, { pct(it) }, tableHeader = "Day" to "CTR") {
                LineChart(ctrPts, { "${pct(it)} CTR" }, integer = false, area = false)
            }
        }
        val subsHistory = snapshots.filter { it.subscribers != null }
        val histPts = subsHistory.map { ChartPoint(LocalDate.ofEpochDay(it.epochDay).format(shortDay), it.subscribers!!.toDouble()) }
        if (histPts.size >= 2) {
            ChartCard("Subscriber count", histPts, { grouped(it.toLong()) }, subtitle = "Recorded by this app each day it loads your channel", tableHeader = "Day" to "Subscribers") {
                LineChart(histPts, { "${grouped(it.toLong())} subscribers" })
            }
        } else if (channel?.value != null) {
            Muted("Subscriber history: the app records your public subscriber count each day it loads your channel, so this chart fills in over time.")
        }
        val vids = top?.value?.videos.orEmpty().filter { (it.views ?: 0.0) > 0 }
        if (vids.isNotEmpty()) {
            val pts = vids.take(10).map { ChartPoint(it.title.ifBlank { it.id }, it.views ?: 0.0) }
            ChartCard("Best videos in this period", pts, { grouped(it.toLong()) }, subtitle = "By views · tap a video for details", tableHeader = "Video" to "Views") {
                BarList(pts, { compact(it.toLong()) }, onClick = { i -> nav.to(VideoRoute(vids[i].id, vids[i].title)) })
            }
        }
        SpaceCard {
            Text("Growth suggestions", style = MaterialTheme.typography.titleSmall)
            Muted("Sends this period's real numbers (and your analyser records, if any) to the team for a practical improvement plan.")
            Spacer(Modifier.height(8.dp))
            AgentButtons("Review by", busy = { false }, enabled = { conn.chatGptReady && it == Agent.CHATGPT || conn.claudeReady && it == Agent.CLAUDE }, onClick = { a ->
                val summary = buildString {
                    appendLine("Period: ${d.startDate} to ${d.endDate} ($days days)")
                    appendLine("Views ${grouped(views.toLong())}; watch time ${num1(watchMin / 60)} hours; subscribers +${grouped(gained.toLong())} / -${grouped(lost.toLong())}")
                    avgDur?.let { appendLine("Average view duration ${duration(it.toInt())}") }
                    avgPct?.let { appendLine("Average percentage viewed ${pct(it)}") }
                    ctr?.let { appendLine("Impressions ${grouped(impressions.toLong())}, CTR ${pct(it)}") }
                    channel?.value?.let { appendLine("Channel totals: ${it.subscriberCount?.let { s -> grouped(s) } ?: "hidden"} subscribers, ${grouped(it.viewCount)} views, ${it.videoCount} videos") }
                    if (vids.isNotEmpty()) {
                        appendLine("Top videos in the period:")
                        vids.take(10).forEach { v -> appendLine("- ${v.title}: ${grouped((v.views ?: 0.0).toLong())} views" + (v.averageViewPercentage?.let { ", viewed ${pct(it)}" } ?: "") + (v.ctr?.let { ", CTR ${pct(it)}" } ?: "")) }
                    }
                    if (metrics.isNotEmpty()) { appendLine(); appendLine("Performance analyser records:"); appendLine(PerformanceAnalyzer.channelSummaryForAi(metrics)) }
                }
                startAiThread(app, nav, "Channel review · ${LocalDate.now().format(shortDay)}", null, Prompts.channelReviewRequest(settings, summary), setOf(a))
            })
        }
    }
}

@Composable
private fun VideosTab() {
    val app = LocalApp.current
    val nav = LocalNav.current
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val running by app.work.running.collectAsStateWithLifecycle()
    val videos by remember { app.channel.observeVideos() }.collectAsStateWithLifecycle(null)
    val loading = running.containsKey("yt-videos")
    fun refresh() = app.work.launch("yt-videos", "Loading videos") { app.channel.refreshVideos() }
    LaunchedEffect(conn.youtubeConnected) {
        if (conn.youtubeConnected && (videos?.fetchedAt ?: 0L) < System.currentTimeMillis() - 3600_000) refresh()
    }
    Column(Modifier.contentWidth(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        if (!YouTubeGate()) return@Column
        Row(verticalAlignment = Alignment.CenterVertically) {
            Muted(videos?.let { "${it.value.videos.size} recent uploads · updated ${relativeTime(it.fetchedAt)}" } ?: "Loading…", Modifier.weight(1f))
            IconButton(onClick = { refresh() }, enabled = !loading) { Icon(Icons.Filled.Refresh, "Refresh") }
        }
        val list = videos?.value?.videos.orEmpty()
        if (list.isEmpty() && !loading) EmptyState(Icons.Outlined.VideoLibrary, "No videos found", "Uploads on your channel will appear here.")
        list.forEach { v ->
            SpaceCard(onClick = { nav.to(VideoRoute(v.id, v.title)) }, padding = 10.dp) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    RemoteImage(v.thumbnailUrl, null, Modifier.width(128.dp).aspectRatio(16f / 9f).clip(RoundedCornerShape(10.dp)))
                    Spacer(Modifier.width(10.dp))
                    Column(Modifier.weight(1f)) {
                        Text(v.title, style = MaterialTheme.typography.bodyMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        Muted(listOfNotNull("${compact(v.views)} views", v.likes?.let { "${compact(it)} likes" }, v.comments?.let { "${compact(it)} comments" }).joinToString(" · "))
                        Muted(listOfNotNull(isoToMillis(v.publishedAt)?.let { formatDate(it) }, v.durationSec?.let { duration(it) }, v.privacyStatus?.takeIf { it != "public" }).joinToString(" · "))
                    }
                }
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Video detail

@Composable
fun VideoScreen(videoId: String, title: String) {
    val app = LocalApp.current
    val nav = LocalNav.current
    val context = LocalContext.current
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val videos by remember { app.channel.observeVideos() }.collectAsStateWithLifecycle(null)
    val running by app.work.running.collectAsStateWithLifecycle()
    var retention by remember { mutableStateOf<RetentionResponse?>(null) }
    var retentionError by remember { mutableStateOf<String?>(null) }
    val v = videos?.value?.videos?.firstOrNull { it.id == videoId }
    LaunchedEffect(videoId, conn.youtubeConnected) {
        if (conn.youtubeConnected && retention == null) {
            app.work.launch("ret-$videoId", "Loading retention", onError = { retentionError = it.message }, onSuccess = { r: RetentionResponse -> retention = r }) { app.channel.retention(videoId) }
        }
    }
    ScreenScaffold(
        title = v?.title ?: title.ifBlank { "Video" }, onBack = { nav.back() },
        actions = { IconButton(onClick = { openUrl(context, "https://youtu.be/$videoId") }) { Icon(Icons.AutoMirrored.Filled.OpenInNew, "Open on YouTube") } },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Column(Modifier.contentWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                if (v != null) {
                    RemoteImage(v.thumbnailUrl, "Thumbnail", Modifier.fillMaxWidth().aspectRatio(16f / 9f).clip(RoundedCornerShape(16.dp)))
                    TileGrid(
                        listOf(
                            Triple("Views", grouped(v.views), null),
                            Triple("Likes", v.likes?.let { grouped(it) } ?: "Hidden", null),
                            Triple("Comments", v.comments?.let { grouped(it) } ?: "Off", null),
                            Triple("Length", v.durationSec?.let { duration(it) } ?: "—", null),
                        ),
                    )
                    Muted(listOfNotNull(isoToMillis(v.publishedAt)?.let { "Published ${formatDate(it)}" }, v.privacyStatus?.let { "Visibility: $it" }).joinToString(" · "))
                }
                val r = retention
                when {
                    r != null && r.points.isNotEmpty() -> {
                        val pts = r.points.map { ChartPoint("${(it.position * 100).toInt()}% through", (it.watchRatio ?: 0.0) * 100) }
                        ChartCard("Audience retention", pts, { pct(it) }, subtitle = "Share of viewers still watching at each point. Over 100% means people rewatched that part.", tableHeader = "Point in video" to "Watching") {
                            LineChart(pts, { "${pct(it)} still watching" }, integer = false)
                        }
                        val rel = r.points.mapNotNull { it.relativePerformance }
                        if (rel.isNotEmpty()) {
                            val avg = rel.average()
                            InfoNote(
                                "Compared with YouTube videos of a similar length, this video's retention is " +
                                    when { avg >= 0.6 -> "above average"; avg >= 0.4 -> "about average"; else -> "below average" } +
                                    " (relative score ${num1(avg * 100)} of 100, where 50 is typical).",
                            )
                        }
                        val drop = r.points.zipWithNext().maxByOrNull { (a, b) -> (a.watchRatio ?: 0.0) - (b.watchRatio ?: 0.0) }
                        if (drop != null && v?.durationSec != null) {
                            val at = (drop.first.position * v.durationSec).toInt()
                            Muted("Biggest drop-off around ${duration(at)}. Check what happens on screen there.")
                        }
                    }
                    running.containsKey("ret-$videoId") -> SpaceCard { Muted("Loading audience retention…") }
                    retentionError != null -> ErrorNote("Retention isn't available: $retentionError")
                    r != null -> Muted("YouTube has no retention data for this video yet (new or very few views).")
                }
                SectionTitle("Improve this video")
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    BusyButton("Title", false, { nav.to(ToolRoute("title", videoId, v?.title ?: title)) }, icon = Icons.Outlined.Title, style = BtnStyle.TONAL)
                    BusyButton("Description", false, { nav.to(ToolRoute("description", videoId, v?.title ?: title)) }, icon = Icons.Outlined.Description, style = BtnStyle.TONAL)
                    BusyButton("Tags", false, { nav.to(ToolRoute("tags", videoId, v?.title ?: title)) }, icon = Icons.Outlined.Label, style = BtnStyle.TONAL)
                    BusyButton("Thumbnail text", false, { nav.to(ToolRoute("thumbtext", videoId, v?.title ?: title)) }, icon = Icons.Outlined.Image, style = BtnStyle.TONAL)
                }
                BusyButton("Import lifetime numbers into the analyser", running.containsKey("yt-import"), {
                    app.work.launch("yt-import", "Importing from YouTube", onSuccess = { n: Int -> app.work.message("Imported $n videos into the analyser.") }) { app.channel.importIntoAnalyser() }
                }, icon = Icons.Filled.CloudDownload, style = BtnStyle.OUTLINED)
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Performance analyser

@Composable
private fun AnalyserTab() {
    val app = LocalApp.current
    val nav = LocalNav.current
    val context = LocalContext.current
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val running by app.work.running.collectAsStateWithLifecycle()
    val metrics by remember { app.channel.observeMetrics() }.collectAsStateWithLifecycle(emptyList())
    var adding by remember { mutableStateOf(false) }
    var csvHelp by remember { mutableStateOf(false) }
    val csv = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) app.work.launch("csv-import", "Importing CSV", onSuccess = { (n, notes): Pair<Int, List<String>> ->
            app.work.message("Imported $n video${if (n == 1) "" else "s"}." + if (notes.isNotEmpty()) " " + notes.joinToString(" ") else "")
        }) { app.channel.importCsv(app.exporter.readText(uri)) }
    }
    Column(Modifier.contentWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        SpaceCard {
            Text("Performance analyser", style = MaterialTheme.typography.titleSmall)
            Muted("Rates each video's views, likes, comments, subscribers gained, watch time, retention and click-through rate, compares it with your channel, and gives practical next steps. Works offline.")
            Spacer(Modifier.height(10.dp))
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                BusyButton("Add video", false, { adding = true }, icon = Icons.Filled.Add, style = BtnStyle.TONAL)
                BusyButton("Import CSV", running.containsKey("csv-import"), { csv.launch(arrayOf("text/*", "application/csv", "application/vnd.ms-excel", "application/octet-stream")) }, icon = Icons.Filled.Upload, style = BtnStyle.TONAL)
                BusyButton("Import from YouTube", running.containsKey("yt-import"), {
                    app.work.launch("yt-import", "Importing from YouTube", onSuccess = { n: Int -> app.work.message("Imported $n videos from YouTube.") }) { app.channel.importIntoAnalyser() }
                }, enabled = conn.youtubeConnected, icon = Icons.Filled.CloudDownload, style = BtnStyle.TONAL)
            }
            TextButton(onClick = { csvHelp = true }) { Text("How to export a CSV from YouTube Studio") }
            if (!conn.youtubeConnected) Muted("Import from YouTube needs YouTube connected (Settings). CSV and manual entry work without it.")
        }
        if (metrics.isEmpty()) {
            EmptyState(Icons.Outlined.Analytics, "No videos in the analyser", "Add a video's numbers by hand, import YouTube Studio's CSV export, or import from YouTube.")
            return@Column
        }
        val r = remember(metrics) { PerformanceAnalyzer.channel(metrics) }
        SpaceCard {
            Text("Channel report · ${r.videoCount} video${if (r.videoCount == 1) "" else "s"}", style = MaterialTheme.typography.titleSmall)
            Spacer(Modifier.height(6.dp))
            LabelValue("Total views", grouped(r.totalViews))
            LabelValue("Median views per video", grouped(r.medianViews))
            r.averageCtr?.let { LabelValue("Average click-through rate", pct(it)) }
            r.averagePercentViewed?.let { LabelValue("Average percentage viewed", pct(it)) }
            r.averageEngagement?.let { LabelValue("Average engagement (likes + comments)", pct(it)) }
            r.subsPerThousand?.let { LabelValue("Subscribers per 1,000 views", num1(it)) }
            r.trendPercent?.let { LabelValue("Views trend (last 3 vs previous 3)", (if (it >= 0) "+" else "") + "${num1(it)}%") }
            r.best?.let { LabelValue("Best video", it.title) }
            if (r.recommendations.isNotEmpty()) {
                Spacer(Modifier.height(8.dp))
                Text("Recommendations", style = MaterialTheme.typography.labelLarge, color = SpaceColors.Cyan)
                r.recommendations.sortedBy { it.priority }.forEachIndexed { i, rec ->
                    Spacer(Modifier.height(4.dp))
                    Text("${i + 1}. ${rec.title}", style = MaterialTheme.typography.bodyMedium)
                    Muted(rec.detail)
                }
            }
            Spacer(Modifier.height(10.dp))
            AgentButtons("Deep analysis by", busy = { false }, enabled = { conn.signedIn }, onClick = { a ->
                startAiThread(app, nav, "Channel analysis", null, Prompts.videoAnalysisRequest(PerformanceAnalyzer.channelSummaryForAi(metrics)), setOf(a))
            })
        }
        val chartPts = metrics.sortedByDescending { it.views }.take(10).map { ChartPoint(it.title, it.views.toDouble()) }
        ChartCard("Views by video", chartPts, { grouped(it.toLong()) }, tableHeader = "Video" to "Views") {
            BarList(chartPts, { compact(it.toLong()) }, onClick = { i -> metrics.sortedByDescending { it.views }.getOrNull(i)?.let { nav.to(MetricRoute(it.id)) } })
        }
        SectionTitle("Videos")
        metrics.forEach { m ->
            val score = remember(m, metrics) { PerformanceAnalyzer.analyse(m, metrics).score }
            SpaceCard(onClick = { nav.to(MetricRoute(m.id)) }, padding = 12.dp) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(m.title, style = MaterialTheme.typography.bodyMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        Muted(listOfNotNull("${compact(m.views)} views", m.ctrPercent?.let { "CTR ${pct(it)}" }, m.avgPercentViewed?.let { "viewed ${pct(it)}" }, m.source.label).joinToString(" · "))
                    }
                    score?.let { Pill("$it/100", scoreColor(it)) }
                }
            }
        }
    }
    if (adding) MetricDialog(null) { adding = false }
    if (csvHelp) AlertDialog(
        onDismissRequest = { csvHelp = false },
        title = { Text("Import from YouTube Studio") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState())) {
                Text(
                    "1. Open YouTube Studio on a computer and go to Analytics › Advanced mode.\n" +
                        "2. Choose the period and make sure the table shows Content (videos).\n" +
                        "3. Add the columns you want: Views, Watch time (hours), Subscribers, Impressions, Impressions click-through rate, Average view duration, Average percentage viewed, Likes, Comments.\n" +
                        "4. Click Export current view › Comma-separated values (.csv).\n" +
                        "5. Unzip it and import \"Table data.csv\" here.\n\n" +
                        "Or fill in the template with your own numbers.",
                    style = MaterialTheme.typography.bodyMedium,
                )
            }
        },
        confirmButton = { TextButton(onClick = { csvHelp = false; shareText(context, CsvImporter.TEMPLATE, "CreatorTeam analyser template.csv") }) { Text("Share template") } },
        dismissButton = { TextButton(onClick = { csvHelp = false }) { Text("Close") } },
        containerColor = SpaceColors.SurfaceHigh,
    )
}

private fun scoreColor(score: Int) = when { score >= 70 -> SpaceColors.Success; score >= 45 -> SpaceColors.Warning; else -> SpaceColors.Error }
private fun ratingColor(r: Rating) = when (r) { Rating.GOOD -> SpaceColors.Success; Rating.OK -> SpaceColors.Warning; Rating.POOR -> SpaceColors.Error; Rating.UNKNOWN -> SpaceColors.TextFaint }

private fun parseDuration(s: String): Int? = if (s.isBlank()) null else CsvImporter.seconds(s.trim())
private fun fmtDuration(sec: Int?) = sec?.let { duration(it) } ?: ""

@Composable
private fun MetricDialog(existing: VideoMetricEntity?, onDismiss: () -> Unit) {
    val app = LocalApp.current
    val m = existing
    var title by rememberSaveable { mutableStateOf(m?.title ?: "") }
    var published by remember { mutableStateOf(m?.publishedAt) }
    var length by rememberSaveable { mutableStateOf(fmtDuration(m?.durationSec)) }
    var views by rememberSaveable { mutableStateOf(m?.views?.toString() ?: "") }
    var likes by rememberSaveable { mutableStateOf(m?.likes?.toString() ?: "") }
    var comments by rememberSaveable { mutableStateOf(m?.comments?.toString() ?: "") }
    var subs by rememberSaveable { mutableStateOf(m?.subscribersGained?.toString() ?: "") }
    var watch by rememberSaveable { mutableStateOf(m?.watchTimeHours?.let { num1(it) } ?: "") }
    var avgDur by rememberSaveable { mutableStateOf(fmtDuration(m?.avgViewDurationSec)) }
    var avgPct by rememberSaveable { mutableStateOf(m?.avgPercentViewed?.let { num1(it) } ?: "") }
    var impressions by rememberSaveable { mutableStateOf(m?.impressions?.toString() ?: "") }
    var ctr by rememberSaveable { mutableStateOf(m?.ctrPercent?.let { num1(it) } ?: "") }
    var notes by rememberSaveable { mutableStateOf(m?.notes ?: "") }
    fun long(s: String) = s.replace(",", "").trim().toDoubleOrNull()?.toLong()
    fun dbl(s: String) = s.replace(",", "").replace("%", "").trim().toDoubleOrNull()
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (m == null) "Add video numbers" else "Edit numbers") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Field(title, { title = it }, "Video title")
                com.spacetoscale.creatorteam.ui.components.DateField("Published", published, { published = it })
                Field(length, { length = it }, "Video length (mm:ss)", placeholder = "12:30")
                Field(views, { views = it }, "Views", number = true)
                Field(likes, { likes = it }, "Likes", number = true)
                Field(comments, { comments = it }, "Comments", number = true)
                Field(subs, { subs = it }, "Subscribers gained", number = true)
                Field(watch, { watch = it }, "Watch time (hours)", number = true)
                Field(avgDur, { avgDur = it }, "Average view duration (mm:ss)", placeholder = "4:05")
                Field(avgPct, { avgPct = it }, "Average percentage viewed (%)", number = true)
                Field(impressions, { impressions = it }, "Impressions", number = true)
                Field(ctr, { ctr = it }, "Impressions click-through rate (%)", number = true)
                Field(notes, { notes = it }, "Notes", singleLine = false)
                Muted("Leave anything you don't know blank; it won't be guessed.")
            }
        },
        confirmButton = {
            TextButton(enabled = title.isNotBlank() && long(views) != null, onClick = {
                val base = m ?: VideoMetricEntity(title = title, source = MetricSource.MANUAL)
                val updated = base.copy(
                    title = title.trim(), publishedAt = published, durationSec = parseDuration(length), views = long(views) ?: 0,
                    likes = long(likes), comments = long(comments), subscribersGained = long(subs), watchTimeHours = dbl(watch),
                    avgViewDurationSec = parseDuration(avgDur), avgPercentViewed = dbl(avgPct), impressions = long(impressions), ctrPercent = dbl(ctr), notes = notes.trim(),
                )
                app.work.launch("metric-save") { app.channel.saveMetric(updated) }
                onDismiss()
            }) { Text("Save") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
        containerColor = SpaceColors.SurfaceHigh,
    )
}

@Composable
fun MetricScreen(id: Long) {
    val app = LocalApp.current
    val nav = LocalNav.current
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val metric by remember(id) { app.channel.observeMetric(id) }.collectAsStateWithLifecycle(null)
    val all by remember { app.channel.observeMetrics() }.collectAsStateWithLifecycle(emptyList())
    var editing by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    val m = metric
    ScreenScaffold(
        title = m?.title ?: "Video report", subtitle = m?.source?.label, onBack = { nav.back() },
        actions = {
            IconButton(onClick = { editing = true }) { Icon(Icons.Filled.Edit, "Edit") }
            IconButton(onClick = { deleting = true }) { Icon(Icons.Filled.Delete, "Delete") }
        },
    ) { padding ->
        if (m == null) return@ScreenScaffold
        val report = remember(m, all) { PerformanceAnalyzer.analyse(m, all) }
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Column(Modifier.contentWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                SpaceCard {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text("Overall score", style = MaterialTheme.typography.titleSmall)
                            Muted("Based on the numbers you have; missing ones aren't guessed.")
                        }
                        Text(report.score?.let { "$it/100" } ?: "—", style = MaterialTheme.typography.headlineSmall)
                    }
                    report.score?.let { Spacer(Modifier.height(8.dp)); Meter(it / 100f, color = scoreColor(it)) }
                    Spacer(Modifier.height(8.dp))
                    LabelValue("Views", grouped(m.views))
                    m.publishedAt?.let { LabelValue("Published", formatDate(it)) }
                    m.durationSec?.let { LabelValue("Length", duration(it)) }
                    m.watchTimeHours?.let { LabelValue("Watch time", "${num1(it)} hours") }
                    m.impressions?.let { LabelValue("Impressions", grouped(it)) }
                }
                SectionTitle("How it did")
                report.insights.forEach { i ->
                    SpaceCard(padding = 12.dp) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Column(Modifier.weight(1f)) {
                                Text(i.name, style = MaterialTheme.typography.bodyMedium)
                                Muted(i.benchmark)
                            }
                            Column(horizontalAlignment = Alignment.End) {
                                Text(i.value, style = MaterialTheme.typography.titleSmall)
                                Pill(i.rating.label, ratingColor(i.rating))
                            }
                        }
                    }
                }
                if (report.comparison.isNotEmpty()) {
                    SectionTitle("Compared with your channel")
                    SpaceCard { report.comparison.forEach { Text("• $it", style = MaterialTheme.typography.bodyMedium) } }
                }
                if (report.recommendations.isNotEmpty()) {
                    SectionTitle("What to do next")
                    report.recommendations.sortedBy { it.priority }.forEachIndexed { idx, rec ->
                        SpaceCard(padding = 12.dp) {
                            Text("${idx + 1}. ${rec.title}", style = MaterialTheme.typography.titleSmall)
                            Muted(rec.detail)
                        }
                    }
                }
                SpaceCard {
                    Text("Deep analysis", style = MaterialTheme.typography.titleSmall)
                    Muted("Sends these numbers and the comparison to ChatGPT or Claude for a detailed write-up you can review.")
                    Spacer(Modifier.height(8.dp))
                    AgentButtons("Analyse with", busy = { false }, enabled = { conn.signedIn }, onClick = { a ->
                        startAiThread(app, nav, "Analysis: ${m.title.take(50)}", null, Prompts.videoAnalysisRequest(PerformanceAnalyzer.summaryForAi(m, report)), setOf(a))
                    })
                }
            }
        }
    }
    if (editing && m != null) MetricDialog(m) { editing = false }
    if (deleting && m != null) ConfirmDialog("Remove from analyser?", "Removes \"${m.title}\" from the analyser on this phone. Nothing changes on YouTube.", "Remove", onConfirm = {
        app.work.launch("metric-del") { app.channel.deleteMetric(m) }
        nav.back()
    }, onDismiss = { deleting = false }, destructive = true)
}

// ---------------------------------------------------------------------------
// Tools

@Composable
private fun ToolsTab() {
    val nav = LocalNav.current
    Column(Modifier.contentWidth(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        ToolCard("Title optimiser", "Check a title against proven rules and get 10 stronger options.", Icons.Outlined.Title) { nav.to(ToolRoute("title")) }
        ToolCard("Description generator", "A search-friendly description with chapters, links and hashtags.", Icons.Outlined.Description) { nav.to(ToolRoute("description")) }
        ToolCard("Tags & keywords", "Tags within YouTube's 500-character limit, search phrases and hashtags.", Icons.Outlined.Label) { nav.to(ToolRoute("tags")) }
        ToolCard("Thumbnail text", "Short, punchy words that work at small sizes.", Icons.Outlined.Image) { nav.to(ToolRoute("thumbtext")) }
        ToolCard("Upload checklist", "Everything to check before you hit publish, per project.", Icons.Outlined.Checklist) { nav.to(ToolRoute("upload")) }
        InfoNote("Open a video from the Videos tab to apply a new title, description or tags straight to YouTube. Editing needs your extra permission, which the app asks for the first time.")
    }
}

@Composable
private fun ToolCard(title: String, body: String, icon: androidx.compose.ui.graphics.vector.ImageVector, onClick: () -> Unit) {
    SpaceCard(onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(icon, null, tint = SpaceColors.Cyan)
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(title, style = MaterialTheme.typography.titleSmall)
                Muted(body)
            }
        }
    }
}

@Composable
fun ToolScreen(tool: String, videoId: String?, initialTitle: String) {
    val app = LocalApp.current
    val nav = LocalNav.current
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val running by app.work.running.collectAsStateWithLifecycle()
    val results by app.work.results.collectAsStateWithLifecycle()
    val videos by remember { app.channel.observeVideos() }.collectAsStateWithLifecycle(null)
    val projects by remember { app.projects.observeProjects() }.collectAsStateWithLifecycle(emptyList())
    val video = videoId?.let { id -> videos?.value?.videos?.firstOrNull { it.id == id } }
    val resultKey = "tool-$tool-${videoId ?: "none"}"
    val result = results[resultKey]
    var title by rememberSaveable { mutableStateOf(video?.title ?: initialTitle) }
    var topic by rememberSaveable { mutableStateOf("") }
    var keyword by rememberSaveable { mutableStateOf("") }
    var chapters by rememberSaveable { mutableStateOf("") }
    var links by rememberSaveable { mutableStateOf("") }
    var output by rememberSaveable { mutableStateOf(when (tool) { "description" -> video?.description ?: ""; "tags" -> video?.tags?.joinToString(", ") ?: ""; else -> "" }) }
    var project by remember { mutableStateOf<ProjectEntity?>(null) }

    fun run(agent: Agent, prompt: String) = app.work.launch("$resultKey-${agent.name}", "${agent.label} is working", onSuccess = { text: String -> app.work.putResult(resultKey, text) }) {
        app.ai.single(agent, prompt).text
    }
    fun applyToYouTube(t: String?, d: String?, tags: List<String>?) {
        val id = videoId ?: return
        if (!conn.youtubeWrite) {
            app.work.emit(UiMessage("Changing videos on YouTube needs your permission first.", youtubeWrite = true))
            return
        }
        app.work.launch("yt-apply-$id", "Updating YouTube", success = "Updated on YouTube") {
            app.channel.updateVideo(id, t, d, tags)
            runCatching { app.channel.refreshVideos() }
        }
    }
    val name = when (tool) { "title" -> "Title optimiser"; "description" -> "Description generator"; "tags" -> "Tags & keywords"; "thumbtext" -> "Thumbnail text"; else -> "Upload checklist" }

    ScreenScaffold(title = name, subtitle = video?.title, onBack = { nav.back() }) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Column(Modifier.contentWidth(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                when (tool) {
                    "title" -> {
                        Field(title, { title = it }, "Title or idea", singleLine = false, maxLines = 3, supporting = "${title.length}/100 characters (aim for under 70)")
                        Field(topic, { topic = it }, "What the video is about (optional)", singleLine = false)
                        Field(keyword, { keyword = it }, "Main search keyword (optional)")
                        val checks = remember(title, keyword) { TextTools.checkTitle(title, keyword) }
                        if (title.isNotBlank()) SpaceCard {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text("Title check", style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                                val score = TextTools.titleScore(checks)
                                Pill("$score/100", scoreColor(score))
                            }
                            checks.forEach { c ->
                                Spacer(Modifier.height(4.dp))
                                Text((if (c.passed) "✓ " else "✗ ") + c.label, style = MaterialTheme.typography.bodyMedium, color = if (c.passed) SpaceColors.Text else SpaceColors.Warning)
                                if (!c.passed) Muted(c.advice)
                            }
                        }
                        AgentButtons("Ideas from", busy = { running.containsKey("$resultKey-${it.name}") }, enabled = { conn.signedIn && title.isNotBlank() }, onClick = { run(it, Prompts.titleOptimiserRequest(title, topic, keyword)) })
                        if (videoId != null) BusyButton("Apply this title on YouTube", running.containsKey("yt-apply-$videoId"), { applyToYouTube(title.trim(), null, null) }, enabled = title.isNotBlank() && title.length <= 100, style = BtnStyle.OUTLINED)
                    }
                    "description" -> {
                        Field(title, { title = it }, "Video title")
                        Field(topic, { topic = it }, "Summary of the video", singleLine = false, minLines = 3)
                        Dropdown("Take chapters from a project's storyboard", listOf<ProjectEntity?>(null) + projects, project, { it?.title ?: "None" }, { p ->
                            project = p
                            if (p != null) app.work.launch("chapters-${p.id}", onSuccess = { c: String -> chapters = c }) {
                                val prod = app.db.studio().forProject(p.id)
                                if (prod == null) "" else TextTools.chapters(app.db.studio().scenes(prod.id))
                            }
                        })
                        Field(chapters, { chapters = it }, "Chapters (optional)", singleLine = false, placeholder = "0:00 Intro")
                        Field(links, { links = it }, "Links to include (optional)", singleLine = false)
                        AgentButtons("Write with", busy = { running.containsKey("$resultKey-${it.name}") }, enabled = { conn.signedIn && title.isNotBlank() }, onClick = { run(it, Prompts.descriptionRequest(title, topic, chapters, links)) })
                        if (result != null) BusyButton("Use this description", false, { output = result }, style = BtnStyle.TEXT)
                        Field(output, { output = it }, "Description", singleLine = false, minLines = 6, maxLines = 40, supporting = "${output.length}/5,000 characters")
                        if (videoId != null) BusyButton("Apply description on YouTube", running.containsKey("yt-apply-$videoId"), { applyToYouTube(null, output, null) }, enabled = output.isNotBlank() && output.length <= 5000, style = BtnStyle.OUTLINED)
                    }
                    "tags" -> {
                        Field(title, { title = it }, "Video title")
                        Field(topic, { topic = it }, "About the video (optional)", singleLine = false)
                        val local = remember(title, topic) { TextTools.keywords("$title. $topic", 12) }
                        if (local.isNotEmpty()) SpaceCard {
                            Text("Keywords found in your text", style = MaterialTheme.typography.titleSmall)
                            Muted("Free, on-device. Tap to add as tags.")
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                local.forEach { k -> TextButton(onClick = { output = (if (output.isBlank()) "" else "$output, ") + k.phrase }) { Text(k.phrase) } }
                            }
                        }
                        AgentButtons("Suggest with", busy = { running.containsKey("$resultKey-${it.name}") }, enabled = { conn.signedIn && title.isNotBlank() }, onClick = { run(it, Prompts.tagsRequest(title, topic)) })
                        if (result != null) {
                            val aiTags = remember(result) { result.substringAfter("## Tags", "").lineSequence().map { it.trim() }.firstOrNull { it.contains(',') }.orEmpty() }
                            if (aiTags.isNotBlank()) BusyButton("Use the suggested tags", false, { output = aiTags }, style = BtnStyle.TEXT)
                        }
                        val tags = output.split(',').map { it.trim() }.filter { it.isNotEmpty() }
                        val len = TextTools.tagsLength(tags)
                        Field(output, { output = it }, "Tags (comma-separated)", singleLine = false, supporting = "${tags.size} tags · $len/500 characters" + if (len > 500) " — too long for YouTube" else "")
                        if (videoId != null) BusyButton("Apply tags on YouTube", running.containsKey("yt-apply-$videoId"), { applyToYouTube(null, null, tags) }, enabled = tags.isNotEmpty() && len <= 500, style = BtnStyle.OUTLINED)
                    }
                    "thumbtext" -> {
                        Field(title, { title = it }, "Video title")
                        AgentButtons("Suggest with", busy = { running.containsKey("$resultKey-${it.name}") }, enabled = { conn.signedIn && title.isNotBlank() }, onClick = { run(it, Prompts.thumbnailTextRequest(title)) })
                        if (result != null) {
                            val options = remember(result) { result.lines().map { it.trim().trimStart('-', '*', '•', ' ').trim('"') }.filter { it.isNotBlank() && it.length <= 40 }.take(10) }
                            SpaceCard {
                                Text("Tap one to start a thumbnail with it", style = MaterialTheme.typography.titleSmall)
                                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    options.forEach { o ->
                                        TextButton(onClick = {
                                            app.work.launch("thumb-from-text", onSuccess = { id: Long -> nav.to(ThumbnailEditorRoute(id)) }) { app.thumbnails.create(title.ifBlank { o }, ThumbDoc.preset("centre", o), null) }
                                        }) { Text(o) }
                                    }
                                }
                            }
                        }
                    }
                    else -> {
                        Dropdown("Project", listOf<ProjectEntity?>(null) + projects, project, { it?.title ?: "Choose a project" }, { project = it })
                        project?.let { p ->
                            val items by remember(p.id) { app.projects.observeUploadChecklist(p.id) }.collectAsStateWithLifecycle(emptyList())
                            LaunchedEffect(p.id) { app.projects.ensureUploadChecklist(p.id) }
                            ChecklistView(items, "Upload checklist", onToggle = { app.work.launch("chk-${it.id}") { app.projects.toggleChecklistItem(it) } }, onReset = { app.work.launch("chk-reset") { app.projects.resetChecklist(Checklists.UPLOAD, p.id) } })
                        } ?: Muted("Pick the project you're about to upload.")
                    }
                }
                if (result != null && tool != "upload") {
                    SpaceCard(accent = SpaceColors.Purple) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("Suggestions", style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                            CopyShareRow(result)
                        }
                        MarkdownText(result)
                        Row {
                            TextButton(onClick = {
                                app.work.launch("tool-save", success = "Saved to documents") {
                                    app.projects.saveDocument(DocumentEntity(projectId = project?.id, kind = if (tool == "description") DocKind.DESCRIPTION else DocKind.AI_OUTPUT, title = "$name: ${title.take(60)}", body = result))
                                }
                            }) { Text("Save") }
                            TextButton(onClick = { app.work.clearResult(resultKey) }) { Text("Clear") }
                        }
                    }
                }
                if (!conn.signedIn && tool != "upload") Muted("AI suggestions need your backend connected (Settings). The on-device checks work without it.")
            }
        }
    }
}
