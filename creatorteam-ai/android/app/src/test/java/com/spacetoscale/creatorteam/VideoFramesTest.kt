package com.spacetoscale.creatorteam

import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.navigation.compose.rememberNavController
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.github.takahirom.roborazzi.captureRoboImage
import com.spacetoscale.creatorteam.data.db.IdeaEntity
import com.spacetoscale.creatorteam.data.db.MessageEntity
import com.spacetoscale.creatorteam.data.db.ProductionEntity
import com.spacetoscale.creatorteam.data.db.ProjectEntity
import com.spacetoscale.creatorteam.data.db.SceneEntity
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
import com.spacetoscale.creatorteam.ui.screens.CreateScreen
import com.spacetoscale.creatorteam.ui.screens.HomeScreen
import com.spacetoscale.creatorteam.ui.screens.MediaLabScreen
import com.spacetoscale.creatorteam.ui.screens.MetricScreen
import com.spacetoscale.creatorteam.ui.screens.ProductionScreen
import com.spacetoscale.creatorteam.ui.screens.ProjectScreen
import com.spacetoscale.creatorteam.ui.screens.SettingsScreen
import com.spacetoscale.creatorteam.ui.screens.TeamScreen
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

/**
 * Renders the screens used in the app's walkthrough video, filled with sample data.
 * Run `./gradlew recordRoborazziDebug --tests '*VideoFramesTest'`; frames go to build/outputs/video-frames.
 */
@RunWith(AndroidJUnit4::class)
@Config(sdk = [36], qualifiers = "w411dp-h891dp-xxhdpi")
class VideoFramesTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()
    private lateinit var app: AppContainer
    private var projectId = 0L
    private var threadId = 0L
    private var productionId = 0L
    private var thumbId = 0L
    private var bestMetricId = 0L

    @Before fun seed() { runBlocking { seedData() } }

    private suspend fun seedData() {
        app = ApplicationProvider.getApplicationContext<CreatorTeamApp>().container
        projectId = app.projects.createProject(ProjectEntity(title = "How Big Is The Universe?", description = "A 15-minute cinematic journey from Earth to the edge of the observable universe.", status = ProjectStatus.SCRIPTING))
        app.projects.createProject(ProjectEntity(title = "What If The Sun Vanished?", status = ProjectStatus.IDEA))
        app.projects.saveTask(TaskEntity(projectId = projectId, title = "Research the latest size estimates", assignee = Assignee.CHATGPT, dueDate = System.currentTimeMillis() + 86_400_000))
        app.projects.saveTask(TaskEntity(projectId = projectId, title = "Review script accuracy", assignee = Assignee.CLAUDE, dueDate = System.currentTimeMillis() + 2 * 86_400_000))
        app.projects.saveTask(TaskEntity(projectId = projectId, title = "Record narration", assignee = Assignee.ME))
        app.projects.saveIdea(IdeaEntity(title = "The loneliest galaxy in the universe", hook = "It has no neighbours for millions of light years.", source = Agent.CLAUDE))
        app.projects.saveIdea(IdeaEntity(title = "What's inside a black hole?", hook = "Physics breaks down. Here's what we actually know.", source = Agent.CHATGPT))

        threadId = app.collab.createThread("Opening hook ideas", projectId)
        app.collab.createThread("Thumbnail concepts for the universe video", projectId)
        val g = UUID.randomUUID().toString()
        app.db.threads().insertAllMessages(listOf(
            MessageEntity(threadId = threadId, author = Agent.OWNER, content = "Give me three opening hooks for the universe video."),
            MessageEntity(threadId = threadId, author = Agent.CHATGPT, compareGroup = g, model = "ChatGPT", content = "1. **If Earth were a grain of sand**, the Sun would be a marble a few metres away, and the observable universe wouldn't fit on Earth.\n2. The light reaching your eyes from the most distant galaxies left them **13 billion years ago**.\n3. Everything you've ever known fits inside a single pixel of this picture.", review = ReviewState.PENDING),
            MessageEntity(threadId = threadId, author = Agent.CLAUDE, compareGroup = g, model = "Claude", content = "- Start with something the viewer can feel: *every atom in your body was made inside a star*.\n- Then zoom out in three steps: Earth, the Milky Way, the observable universe.\n\nAccuracy check: the observable universe is about **93 billion light years** across, not 13.8 billion."),
        ))

        productionId = app.studio.create(projectId, "How Big Is The Universe?", ProductionEntity(projectId = projectId, topic = "The true scale of the observable universe", keyPoints = "Earth → Solar System → Milky Way → Laniakea → observable universe"))
        app.studio.saveSection(
            productionId, StudioSection.SCRIPT,
            """
            ## Cold open (0:00–0:30)
            **[VISUAL: slow push-in on a single grain of sand]**
            Look up tonight. Every star you can see belongs to our own galaxy, and our galaxy is one of two trillion.

            ## Part 1 – Home (0:30–3:00)
            **[VISUAL: Earth from orbit, the Moon sliding into frame]**
            Let's start with something we can hold in our heads. If Earth were the size of a grain of sand...
            """.trimIndent(),
            Agent.CHATGPT, ReviewState.PENDING,
        )
        listOf(
            SceneEntity(productionId = productionId, orderIndex = 0, title = "Cold open", durationSec = 30, visuals = "Slow push-in on a single grain of sand on a dark beach", narration = "Look up tonight. Every star you can see belongs to our own galaxy...", onScreenText = "HOW BIG IS IT?", audio = "Low ambient drone, rising"),
            SceneEntity(productionId = productionId, orderIndex = 1, title = "Home", durationSec = 150, visuals = "Earth from orbit; the Moon slides into frame", narration = "Let's start with something we can hold in our heads...", audio = "Soft piano enters"),
            SceneEntity(productionId = productionId, orderIndex = 2, title = "The Solar System", durationSec = 180, visuals = "Pull back past Mars, Jupiter and the Kuiper Belt", narration = "Light from the Sun takes eight minutes to reach us...", onScreenText = "1 AU = 150 million km"),
            SceneEntity(productionId = productionId, orderIndex = 3, title = "The Milky Way", durationSec = 210, visuals = "Galaxy rotation; marker shows the Sun", narration = "Our Sun is one of around 100 to 400 billion stars..."),
        ).forEach { app.studio.saveScene(it) }

        thumbId = app.thumbnails.create("Universe thumbnail", ThumbDoc.preset("left", "HOW BIG IS IT?"), projectId)
        bestMetricId = app.channel.saveMetric(VideoMetricEntity(title = "How Big Is The Universe?", views = 42_000, likes = 2100, comments = 300, subscribersGained = 380, ctrPercent = 7.8, avgPercentViewed = 46.0, avgViewDurationSec = 410, durationSec = 900, impressions = 520_000))
        app.channel.saveMetric(VideoMetricEntity(title = "The Edge Of The Solar System", views = 8_400, likes = 300, comments = 41, subscribersGained = 40, ctrPercent = 4.1, avgPercentViewed = 31.0, avgViewDurationSec = 250, durationSec = 780))
        app.channel.saveMetric(VideoMetricEntity(title = "Neutron Stars In 60 Seconds", views = 2_100, likes = 90, comments = 6, subscribersGained = 3, ctrPercent = 2.2, avgPercentViewed = 71.0, durationSec = 58))
        app.settings.setOnboardingDone(true)
    }

    private fun frame(name: String, waitFor: String?, then: () -> Unit = {}, content: @Composable () -> Unit) {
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
        then()
        rule.waitForIdle()
        rule.onRoot().captureRoboImage("build/outputs/video-frames/$name.png")
    }

    private fun tap(text: String) {
        rule.onAllNodesWithText(text).onFirst().performClick()
        rule.waitForIdle()
    }

    @Test fun f01Home() = frame("01_home", "How Big Is The Universe?") { HomeScreen() }
    @Test fun f02Team() = frame("02_team", "Opening hook ideas") { TeamScreen() }
    @Test fun f03ThreadChatGpt() = frame("03_thread_chatgpt", "grain of sand") { ThreadScreen(threadId) }
    @Test fun f04ThreadClaude() = frame("04_thread_claude", "grain of sand", then = { tap("Claude") }) { ThreadScreen(threadId) }
    @Test fun f05Project() = frame("05_project", "Review script accuracy") { ProjectScreen(projectId) }
    @Test fun f06Create() = frame("06_create", "Video studio") { CreateScreen() }
    @Test fun f07Brief() = frame("07_brief", "Targets") { ProductionScreen(productionId) }
    @Test fun f08Writing() = frame("08_writing", "Targets", then = { tap("Writing") }) { ProductionScreen(productionId) }
    @Test fun f09Storyboard() = frame("09_storyboard", "Targets", then = { tap("Storyboard") }) { ProductionScreen(productionId) }
    @Test fun f10Thumbnail() = frame("10_thumbnail", "Thumbnail canvas") { ThumbnailEditorScreen(thumbId) }
    @Test fun f11Media() = frame("11_media", "Voice engine") { MediaLabScreen(0) }
    @Test fun f12Analyser() = frame("12_analyser", "Neutron Stars") { ChannelScreen(2) }
    @Test fun f13Metric() = frame("13_metric", "How it did") { MetricScreen(bestMetricId) }
    @Test fun f14Settings() = frame("14_settings", "Your backend") { SettingsScreen() }
}
