package com.spacetoscale.creatorteam.ui

import androidx.compose.runtime.staticCompositionLocalOf
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavHostController
import com.spacetoscale.creatorteam.AppContainer
import kotlinx.serialization.Serializable

@Serializable object HomeRoute
@Serializable object TeamRoute
@Serializable data class ThreadRoute(val id: Long)
@Serializable object CreateRoute
@Serializable object ProjectsRoute
@Serializable data class ProjectRoute(val id: Long)
@Serializable data class ChannelRoute(val tab: Int = 0)
@Serializable data class VideoRoute(val videoId: String, val title: String = "")
@Serializable data class MetricRoute(val id: Long)
@Serializable data class ToolRoute(val tool: String, val videoId: String? = null, val title: String = "")
@Serializable object StudioRoute
@Serializable data class ProductionRoute(val id: Long)
@Serializable object ThumbnailsRoute
@Serializable data class ThumbnailEditorRoute(val id: Long)
@Serializable data class MediaLabRoute(val tab: Int = 0)
@Serializable data class AudioEditRoute(val assetId: Long)
@Serializable object IdeasRoute
@Serializable object DocumentsRoute
@Serializable data class DocumentRoute(val id: Long)
@Serializable object SettingsRoute
@Serializable object SetupGuideRoute
@Serializable object PrivacyRoute
@Serializable object OnboardingRoute

/** Thin wrapper so screens don't depend on the nav controller directly. */
class Nav(val controller: NavHostController) {
    fun to(route: Any) = controller.navigate(route) { launchSingleTop = true }
    fun back() { if (!controller.popBackStack()) Unit }
    fun tab(route: Any) = controller.navigate(route) {
        popUpTo(controller.graph.findStartDestination().id) { saveState = true }
        launchSingleTop = true
        restoreState = true
    }
    fun replace(route: Any) = controller.navigate(route) {
        controller.currentDestination?.id?.let { popUpTo(it) { inclusive = true } }
        launchSingleTop = true
    }
}

val LocalApp = staticCompositionLocalOf<AppContainer> { error("No app container") }
val LocalNav = staticCompositionLocalOf<Nav> { error("No navigation") }
