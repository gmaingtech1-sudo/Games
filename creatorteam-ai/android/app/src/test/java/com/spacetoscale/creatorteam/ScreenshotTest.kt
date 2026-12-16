package com.spacetoscale.creatorteam

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.onNodeWithText
import androidx.navigation.compose.rememberNavController
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.github.takahirom.roborazzi.captureRoboImage
import com.spacetoscale.creatorteam.data.db.DocumentEntity
import com.spacetoscale.creatorteam.data.db.IdeaEntity
import com.spacetoscale.creatorteam.data.db.MessageEntity
import com.spacetoscale.creatorteam.data.db.ProductionEntity
import com.spacetoscale.creatorteam.data.db.ProjectEntity
import com.spacetoscale.creatorteam.data.db.TaskEntity
import com.spacetoscale.creatorteam.data.db.VideoMetricEntity
import com.spacetoscale.creatorteam.domain.Agent
import com.spacetoscale.creatorteam.domain.Assignee
import com.spacetoscale.creatorteam.domain.ProjectStatus
import com.spacetoscale.creatorteam.domain.ReviewState
import com.spacetoscale.creatorteam.domain.StudioSection
import com.spacetoscale.creatorteam.thumbnail.ThumbDoc
import com.spacetoscale.creatorteam.ui.LocalApp
import com.spacetoscale.creatorteam.ui.LocalNav
import com.spacetoscale.creatorteam.ui.Nav
import com.spacetoscale.creatorteam.ui.screens.ChannelScreen
import com.spacetoscale.creatorteam.ui.screens.HomeScreen
import com.spacetoscale.creatorteam.ui.screens.MediaLabScreen
import com.spacetoscale.creatorteam.ui.screens.OnboardingScreen
import com.spacetoscale.creatorteam.ui.screens.ProductionScreen
import com.spacetoscale.creatorteam.ui.screens.ProjectScreen
import com.spacetoscale.creatorteam.ui.screens.SettingsScreen
import com.spacetoscale.creatorteam.ui.screens.ThreadScreen
import com.spacetoscale.creatorteam.ui.screens.ThumbnailEditorScreen
import com.spacetoscale.creatorteam.ui.theme.CreatorTeamTheme
import com.spacetoscale.creatorteam.ui.theme.SpaceBackground
import kotlinx.coroutines.runBlocking
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config
import java.util.UUID

/** Renders the main screens with sample data so layouts can be checked by eye (build/outputs/roborazzi). */
@RunWith(AndroidJUnit4::class)
@Config(sdk = [36], qualifiers = "w411dp-h891dp-xxhdpi")
class ScreenshotTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()
    private lateinit var app: AppContainer
    private var projectId = 0L
    private var threadId = 0L
    private var productionId = 0L
    private var thumbId = 0L

    @Before fun seed() { runBlocking { seedData() } }

    private suspend fun seedData() {
        app = ApplicationProvider.getApplicationContext<CreatorTeamApp>().container
        projectId = app.projects.createProject(ProjectEntity(title = "How Big Is The Universe?", description = "A 15-minute cinematic journey from Earth to the edge of the observable universe.", status = ProjectStatus.SCRIPTING))
        app.projects.createProject(ProjectEntity(title = "What If The Sun Vanished?", status = ProjectStatus.IDEA))
        app.projects.saveTask(TaskEntity(projectId = projectId, title = "Research the latest size estimates", assignee = Assignee.CHATGPT, dueDate = System.currentTimeMillis() + 86_400_000))
        app.projects.saveTask(TaskEntity(projectId = projectId, title = "Review script accuracy", assignee = Assignee.CLAUDE))
        app.projects.saveTask(TaskEntity(projectId = projectId, title = "Record narration", assignee = Assignee.ME))
        app.projects.saveDocument(DocumentEntity(projectId = projectId, title = "Script draft", body = "# Cold open\nLook up."))
        app.projects.saveIdea(IdeaEntity(title = "The loneliest galaxy in the universe", hook = "It has no neighbours for millions of light years.", source = Agent.CLAUDE))
        threadId = app.collab.createThread("Opening hook ideas", projectId)
        val g = UUID.randomUUID().toString()
        app.db.threads().insertAllMessages(listOf(
            MessageEntity(threadId = threadId, author = Agent.OWNER, content = "Give me three opening hooks for the universe video."),
            MessageEntity(threadId = threadId, author = Agent.CHATGPT, compareGroup = g, model = "gpt-6.3-astra", content = "1. **If Earth were a grain of sand**, the observable universe would be...\n2. Light from the edge has travelled 13.8 billion years.\n3. Everything you've ever known fits in a single pixel.", review = ReviewState.PENDING),
            MessageEntity(threadId = threadId, author = Agent.CLAUDE, compareGroup = g, model = "claude-opus-5-5", content = "- Start with a fact the viewer can feel: *you are made of stars*.\n- Then zoom out in three steps.\n\nOne accuracy note: the observable universe is about **93 billion light years** across."),
        ))
        productionId = app.studio.create(projectId, "How Big Is The Universe?", ProductionEntity(projectId = projectId, topic = "The true scale of the observable universe", keyPoints = "Earth → Solar System → Milky Way → Laniakea → observable universe"))
        app.studio.saveSection(productionId, StudioSection.SCRIPT, "Look up. Every point of light you can see is a star in our own galaxy...", Agent.CHATGPT, ReviewState.PENDING)
        thumbId = app.thumbnails.create("Universe thumbnail", ThumbDoc.preset("left", "HOW BIG IS IT?"), projectId)
        listOf(
            VideoMetricEntity(title = "How Big Is The Universe?", views = 42_000, likes = 2100, comments = 300, subscribersGained = 380, ctrPercent = 7.8, avgPercentViewed = 46.0, avgViewDurationSec = 410, durationSec = 900, impressions = 520_000),
            VideoMetricEntity(title = "The Edge Of The Solar System", views = 8_400, likes = 300, comments = 41, subscribersGained = 40, ctrPercent = 4.1, avgPercentViewed = 31.0, avgViewDurationSec = 250, durationSec = 780),
            VideoMetricEntity(title = "Neutron Stars In 60 Seconds", views = 2_100, likes = 90, comments = 6, subscribersGained = 3, ctrPercent = 2.2, avgPercentViewed = 71.0, durationSec = 58),
        ).forEach { app.channel.saveMetric(it) }
        app.settings.setOnboardingDone(true)
    }

    private fun shoot(name: String, waitFor: String? = null, content: @Composable () -> Unit) {
        rule.setContent {
            val nav = Nav(rememberNavController())
            CreatorTeamTheme {
                CompositionLocalProvider(LocalApp provides app, LocalNav provides nav) {
                    SpaceBackground(Modifier.fillMaxSize(), animate = false) { content() }
                }
            }
        }
        if (waitFor != null) rule.waitUntil(10_000) {
            rule.onAllNodesWithText(waitFor, substring = true).fetchSemanticsNodes().isNotEmpty() ||
                rule.onAllNodesWithContentDescription(waitFor).fetchSemanticsNodes().isNotEmpty()
        }
        rule.waitForIdle()
        rule.onRoot().captureRoboImage("build/outputs/roborazzi/$name.png")
    }

    @Test fun onboarding() = shoot("01_onboarding", "Welcome") { OnboardingScreen() }

    /** The backend page of the welcome tour with the larger text size many phones use. */
    @Test fun onboardingBackendLargeText() {
        org.robolectric.RuntimeEnvironment.setFontScale(1.3f)
        rule.setContent {
            val nav = Nav(rememberNavController())
            CreatorTeamTheme {
                CompositionLocalProvider(LocalApp provides app, LocalNav provides nav) {
                    SpaceBackground(Modifier.fillMaxSize(), animate = false) { OnboardingScreen() }
                }
            }
        }
        repeat(3) { rule.onNodeWithText("Next").performClick(); rule.waitForIdle() }
        rule.waitUntil(5_000) { rule.onAllNodesWithText("Skip for now").fetchSemanticsNodes().isNotEmpty() }
        rule.onRoot().captureRoboImage("build/outputs/roborazzi/01b_onboarding_backend_large_text.png")
    }
    @Test fun home() = shoot("02_home", "How Big Is The Universe?") { HomeScreen() }
    @Test fun thread() = shoot("03_thread", "Opening hook ideas") { ThreadScreen(threadId) }
    @Test fun project() = shoot("04_project", "Review script accuracy") { ProjectScreen(projectId) }
    @Test fun production() = shoot("05_production", "Targets") { ProductionScreen(productionId) }
    @Test fun thumbnailEditor() = shoot("06_thumbnail", "Thumbnail canvas") { ThumbnailEditorScreen(thumbId) }
    @Test fun mediaLab() = shoot("07_media", "Voice engine") { MediaLabScreen(0) }
    @Test fun channelGate() = shoot("08_channel", null) { ChannelScreen(0) }
    @Test fun analyser() = shoot("09_analyser", "Neutron Stars") { ChannelScreen(2) }
    @Test fun settings() = shoot("10_settings", "Your backend") { SettingsScreen() }
}
