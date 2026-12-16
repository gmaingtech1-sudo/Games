package com.spacetoscale.creatorteam

import android.graphics.BitmapFactory
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.spacetoscale.creatorteam.data.db.AppDatabase
import com.spacetoscale.creatorteam.data.db.DocumentEntity
import com.spacetoscale.creatorteam.data.db.MessageEntity
import com.spacetoscale.creatorteam.data.db.ProjectEntity
import com.spacetoscale.creatorteam.data.db.TaskEntity
import com.spacetoscale.creatorteam.data.db.VideoMetricEntity
import com.spacetoscale.creatorteam.data.settings.MemoryTokenProvider
import com.spacetoscale.creatorteam.domain.Agent
import com.spacetoscale.creatorteam.domain.ProductionFormat
import com.spacetoscale.creatorteam.domain.StudioSection
import com.spacetoscale.creatorteam.thumbnail.ExportFormat
import com.spacetoscale.creatorteam.thumbnail.SpaceTemplate
import com.spacetoscale.creatorteam.thumbnail.ThumbBackground
import com.spacetoscale.creatorteam.thumbnail.ThumbDoc
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config
import java.io.File

@RunWith(AndroidJUnit4::class)
@Config(sdk = [36])
class RobolectricRepoTest {
    private lateinit var app: AppContainer

    @Before fun setUp() {
        val ctx = ApplicationProvider.getApplicationContext<CreatorTeamApp>()
        app = AppContainer(ctx, db = AppDatabase.create(ctx, inMemory = true), tokens = MemoryTokenProvider())
    }

    @Test fun backupRoundTripAndErase() = runBlocking {
        val pid = app.projects.createProject(ProjectEntity(title = "How big is the universe?"))
        app.projects.saveTask(TaskEntity(projectId = pid, title = "Write the script"))
        app.projects.saveDocument(DocumentEntity(projectId = pid, title = "Script v1", body = "Look up."))
        val tid = app.collab.createThread("Ideas", pid)
        app.db.threads().insertAllMessages(listOf(MessageEntity(threadId = tid, author = Agent.CLAUDE, content = "Try a cold open.")))
        val prodId = app.studio.create(pid, "How big is the universe?", com.spacetoscale.creatorteam.data.db.ProductionEntity(projectId = pid, format = ProductionFormat.DOCUMENTARY, topic = "Scale"))
        app.studio.saveSection(prodId, StudioSection.SCRIPT, "Narration text")
        app.studio.addScene(prodId)
        app.thumbnails.create("Thumb", ThumbDoc.preset("centre", "HOW BIG?"), pid)
        app.channel.saveMetric(VideoMetricEntity(title = "Old video", views = 1234))

        val json = app.backup.export()
        val parsed = app.backup.parse(json)
        assertTrue(parsed.itemCount >= 8)

        app.backup.eraseAll()
        assertTrue(app.db.projects().all().isEmpty())
        assertTrue(app.db.threads().allMessages().isEmpty())

        app.backup.restore(parsed)
        assertEquals("How big is the universe?", app.db.projects().all().single().title)
        assertEquals(1, app.db.tasks().all().size)
        assertEquals(1, app.db.threads().allMessages().size)
        assertEquals("Narration text", app.db.studio().allSections().first { it.section == StudioSection.SCRIPT }.content)
        assertEquals(1, app.db.studio().allScenes().size)
        assertEquals(1, app.db.thumbnails().all().size)
        assertEquals(1234L, app.db.metrics().all().single().views)
        assertTrue(app.db.checklists().all().isNotEmpty())
    }

    @Test fun rejectsForeignFiles() {
        assertTrue(runCatching { app.backup.parse("{\"hello\":1}") }.isFailure)
        assertTrue(runCatching { app.backup.parse("not json") }.isFailure)
    }

    @Test fun rendersAndExportsThumbnails() = runBlocking {
        for (t in SpaceTemplate.entries) {
            val bmp = app.thumbnails.renderer.render(ThumbDoc(background = ThumbBackground(template = t)), 320, 180)
            assertEquals(320, bmp.width)
            val distinct = (0 until 40).map { i -> bmp.getPixel((i * 7) % 320, (i * 13) % 180) }.toSet()
            assertTrue("${t.name} should not be blank", distinct.size > 3)
        }
        val doc = ThumbDoc.preset("badge", "THE EDGE OF SPACE")
        val png = app.thumbnails.export(doc, ExportFormat.PNG)
        assertEquals(0x89.toByte(), png.bytes[0])
        val jpeg = app.thumbnails.export(doc, ExportFormat.JPEG, 90)
        assertTrue(jpeg.bytes[0] == 0xFF.toByte() && jpeg.bytes[1] == 0xD8.toByte())
        val decoded = BitmapFactory.decodeByteArray(jpeg.bytes, 0, jpeg.bytes.size)
        assertEquals(1280, decoded.width)
        assertEquals(720, decoded.height)
        assertTrue(!jpeg.overYouTubeLimit)

        val id = app.thumbnails.create("Saved", doc, null)
        val e = app.thumbnails.get(id)!!
        assertTrue(File(e.previewPath!!).exists())
        assertEquals(doc, app.thumbnails.decode(e))
    }

    @Test fun csvImportStoresMetrics() = runBlocking {
        val (added, problems) = app.channel.importCsv(com.spacetoscale.creatorteam.domain.CsvImporter.TEMPLATE)
        assertEquals(1, added)
        assertTrue(problems.isEmpty())
        assertEquals(12500L, app.channel.observeMetrics().first().single().views)
    }
}
