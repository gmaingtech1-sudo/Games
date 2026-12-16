package com.spacetoscale.creatorteam.ui

import android.content.Context
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Dashboard
import androidx.compose.material.icons.filled.Folder
import androidx.compose.material.icons.filled.Forum
import androidx.compose.material.icons.filled.Insights
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Dashboard
import androidx.compose.material.icons.outlined.Folder
import androidx.compose.material.icons.outlined.Forum
import androidx.compose.material.icons.outlined.Insights
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.NavigationRailItemDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarDuration
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.SnackbarResult
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavDestination.Companion.hasRoute
import androidx.navigation.NavDestination.Companion.hierarchy
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.toRoute
import com.spacetoscale.creatorteam.AppContainer
import com.spacetoscale.creatorteam.data.settings.AppSettings
import com.spacetoscale.creatorteam.ui.components.openUrl
import com.spacetoscale.creatorteam.ui.screens.AudioEditScreen
import com.spacetoscale.creatorteam.ui.screens.ChannelScreen
import com.spacetoscale.creatorteam.ui.screens.CreateScreen
import com.spacetoscale.creatorteam.ui.screens.DocumentScreen
import com.spacetoscale.creatorteam.ui.screens.DocumentsScreen
import com.spacetoscale.creatorteam.ui.screens.HomeScreen
import com.spacetoscale.creatorteam.ui.screens.IdeasScreen
import com.spacetoscale.creatorteam.ui.screens.MediaLabScreen
import com.spacetoscale.creatorteam.ui.screens.MetricScreen
import com.spacetoscale.creatorteam.ui.screens.OnboardingScreen
import com.spacetoscale.creatorteam.ui.screens.PrivacyScreen
import com.spacetoscale.creatorteam.ui.screens.ProductionScreen
import com.spacetoscale.creatorteam.ui.screens.ProjectScreen
import com.spacetoscale.creatorteam.ui.screens.ProjectsScreen
import com.spacetoscale.creatorteam.ui.screens.SettingsScreen
import com.spacetoscale.creatorteam.ui.screens.SetupGuideScreen
import com.spacetoscale.creatorteam.ui.screens.StudioScreen
import com.spacetoscale.creatorteam.ui.screens.TeamScreen
import com.spacetoscale.creatorteam.ui.screens.ThreadScreen
import com.spacetoscale.creatorteam.ui.screens.ThumbnailEditorScreen
import com.spacetoscale.creatorteam.ui.screens.ThumbnailsScreen
import com.spacetoscale.creatorteam.ui.screens.ToolScreen
import com.spacetoscale.creatorteam.ui.screens.VideoScreen
import com.spacetoscale.creatorteam.ui.theme.SpaceBackground
import com.spacetoscale.creatorteam.ui.theme.SpaceColors
import kotlinx.coroutines.delay

private data class Tab(val route: Any, val label: String, val icon: ImageVector, val selectedIcon: ImageVector)

private val tabs = listOf(
    Tab(HomeRoute, "Home", Icons.Outlined.Dashboard, Icons.Filled.Dashboard),
    Tab(TeamRoute, "Team", Icons.Outlined.Forum, Icons.Filled.Forum),
    Tab(CreateRoute, "Create", Icons.Outlined.AutoAwesome, Icons.Filled.AutoAwesome),
    Tab(ProjectsRoute, "Projects", Icons.Outlined.Folder, Icons.Filled.Folder),
    Tab(ChannelRoute(), "Channel", Icons.Outlined.Insights, Icons.Filled.Insights),
)

/** Opens Google's consent page for YouTube in a browser tab. */
fun connectYouTube(app: AppContainer, context: Context, write: Boolean) {
    app.work.launch(
        key = "yt-connect",
        label = "Opening Google sign-in",
        onSuccess = { url: String -> openUrl(context, url) },
    ) { app.channel.connect(write).authUrl }
}

@Composable
fun AppRoot(app: AppContainer) {
    val settings by app.settings.settings.collectAsStateWithLifecycle(initialValue = null as AppSettings?)
    val context = LocalContext.current
    val nav = rememberNavController()
    val navWrapper = remember(nav) { Nav(nav) }
    val snackbar = remember { SnackbarHostState() }
    var askWrite by rememberSaveable { mutableStateOf(false) }
    val pending by remember { app.collab.observePendingCount() }.collectAsStateWithLifecycle(initialValue = 0)
    val jobs by remember { app.media.observeJobs() }.collectAsStateWithLifecycle(initialValue = emptyList())

    LaunchedEffect(Unit) { app.connection.refresh() }

    // Check running video generations while the app is open.
    val anyRunning = jobs.any { it.status == "running" }
    LaunchedEffect(anyRunning) {
        while (anyRunning) {
            delay(20_000)
            runCatching { app.media.pollJobs() }.onSuccess { if (it > 0) app.work.message("$it video clip${if (it == 1) "" else "s"} finished and saved to your media library.") }
        }
    }

    LaunchedEffect(Unit) {
        app.work.messages.collect { m ->
            if (m.youtubeWrite) askWrite = true
            val result = snackbar.showSnackbar(
                message = m.text,
                actionLabel = if (m.setup) "Settings" else null,
                withDismissAction = !m.setup,
                duration = if (m.setup || m.text.length > 90) SnackbarDuration.Long else SnackbarDuration.Short,
            )
            if (result == SnackbarResult.ActionPerformed) navWrapper.to(SettingsRoute)
        }
    }

    if (askWrite) {
        AlertDialog(
            onDismissRequest = { askWrite = false },
            title = { Text("Allow editing on YouTube?") },
            text = {
                Text(
                    "To change a video's title, description or tags from this app, Google needs your permission to manage your YouTube videos. " +
                        "You'll be taken to Google to approve it. You can remove the permission any time in Settings or at myaccount.google.com/permissions.",
                )
            },
            confirmButton = { TextButton(onClick = { askWrite = false; connectYouTube(app, context, write = true) }) { Text("Continue to Google") } },
            dismissButton = { TextButton(onClick = { askWrite = false }) { Text("Not now") } },
            containerColor = SpaceColors.SurfaceHigh,
        )
    }

    val s = settings
    CompositionLocalProvider(LocalApp provides app, LocalNav provides navWrapper) {
        Box(Modifier.fillMaxSize()) {
            SpaceBackground(Modifier.fillMaxSize()) {}
            if (s == null) return@Box
            val backStack by nav.currentBackStackEntryAsState()
            val dest = backStack?.destination
            val showNav = tabs.any { t -> dest?.hierarchy?.any { it.hasRoute(t.route::class) } == true }
            BoxWithConstraints(Modifier.fillMaxSize()) {
                val wide = maxWidth >= 600.dp
                Scaffold(
                    containerColor = Color.Transparent,
                    contentColor = MaterialTheme.colorScheme.onBackground,
                    contentWindowInsets = WindowInsets.safeDrawing,
                    snackbarHost = { SnackbarHost(snackbar) },
                    bottomBar = {
                        if (showNav && !wide) {
                            NavigationBar(containerColor = SpaceColors.Navy.copy(alpha = 0.94f)) {
                                for (t in tabs) {
                                    val sel = dest?.hierarchy?.any { it.hasRoute(t.route::class) } == true
                                    NavigationBarItem(
                                        selected = sel,
                                        onClick = { navWrapper.tab(t.route) },
                                        icon = { TabIcon(t, sel, if (t.route == TeamRoute) pending else 0) },
                                        label = { Text(t.label) },
                                        colors = NavigationBarItemDefaults.colors(indicatorColor = SpaceColors.Blue.copy(alpha = 0.3f)),
                                    )
                                }
                            }
                        }
                    },
                ) { inner ->
                    val bottomPad = PaddingValues(bottom = inner.calculateBottomPadding())
                    Row(Modifier.fillMaxSize().padding(bottomPad).consumeWindowInsets(bottomPad)) {
                        if (showNav && wide) {
                            NavigationRail(
                                containerColor = SpaceColors.Navy.copy(alpha = 0.9f),
                                modifier = Modifier.fillMaxHeight().windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Start + WindowInsetsSides.Vertical)),
                            ) {
                                for (t in tabs) {
                                    val sel = dest?.hierarchy?.any { it.hasRoute(t.route::class) } == true
                                    NavigationRailItem(
                                        selected = sel,
                                        onClick = { navWrapper.tab(t.route) },
                                        icon = { TabIcon(t, sel, if (t.route == TeamRoute) pending else 0) },
                                        label = { Text(t.label) },
                                        colors = NavigationRailItemDefaults.colors(indicatorColor = SpaceColors.Blue.copy(alpha = 0.3f)),
                                    )
                                }
                            }
                        }
                        Box(Modifier.weight(1f).fillMaxHeight()) {
                            NavHost(nav, startDestination = if (s.onboardingDone) HomeRoute else OnboardingRoute) {
                                composable<OnboardingRoute> { OnboardingScreen() }
                                composable<HomeRoute> { HomeScreen() }
                                composable<TeamRoute> { TeamScreen() }
                                composable<ThreadRoute> { ThreadScreen(it.toRoute<ThreadRoute>().id) }
                                composable<CreateRoute> { CreateScreen() }
                                composable<ProjectsRoute> { ProjectsScreen() }
                                composable<ProjectRoute> { ProjectScreen(it.toRoute<ProjectRoute>().id) }
                                composable<ChannelRoute> { ChannelScreen(it.toRoute<ChannelRoute>().tab) }
                                composable<VideoRoute> { val r = it.toRoute<VideoRoute>(); VideoScreen(r.videoId, r.title) }
                                composable<MetricRoute> { MetricScreen(it.toRoute<MetricRoute>().id) }
                                composable<ToolRoute> { val r = it.toRoute<ToolRoute>(); ToolScreen(r.tool, r.videoId, r.title) }
                                composable<StudioRoute> { StudioScreen() }
                                composable<ProductionRoute> { ProductionScreen(it.toRoute<ProductionRoute>().id) }
                                composable<ThumbnailsRoute> { ThumbnailsScreen() }
                                composable<ThumbnailEditorRoute> { ThumbnailEditorScreen(it.toRoute<ThumbnailEditorRoute>().id) }
                                composable<MediaLabRoute> { MediaLabScreen(it.toRoute<MediaLabRoute>().tab) }
                                composable<AudioEditRoute> { AudioEditScreen(it.toRoute<AudioEditRoute>().assetId) }
                                composable<IdeasRoute> { IdeasScreen() }
                                composable<DocumentsRoute> { DocumentsScreen() }
                                composable<DocumentRoute> { DocumentScreen(it.toRoute<DocumentRoute>().id) }
                                composable<SettingsRoute> { SettingsScreen() }
                                composable<SetupGuideRoute> { SetupGuideScreen() }
                                composable<PrivacyRoute> { PrivacyScreen() }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun TabIcon(t: Tab, selected: Boolean, badge: Int) {
    if (badge > 0) {
        BadgedBox(badge = { Badge { Text(if (badge > 99) "99+" else badge.toString()) } }) {
            Icon(if (selected) t.selectedIcon else t.icon, contentDescription = null)
        }
    } else {
        Icon(if (selected) t.selectedIcon else t.icon, contentDescription = null)
    }
}
