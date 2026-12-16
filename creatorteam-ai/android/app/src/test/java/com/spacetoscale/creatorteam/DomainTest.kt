package com.spacetoscale.creatorteam

import com.spacetoscale.creatorteam.data.db.SceneEntity
import com.spacetoscale.creatorteam.data.db.VideoMetricEntity
import com.spacetoscale.creatorteam.data.repo.MediaRepository
import com.spacetoscale.creatorteam.domain.CsvImporter
import com.spacetoscale.creatorteam.domain.PerformanceAnalyzer
import com.spacetoscale.creatorteam.domain.Rating
import com.spacetoscale.creatorteam.domain.TextTools
import com.spacetoscale.creatorteam.thumbnail.LayerType
import com.spacetoscale.creatorteam.thumbnail.ThumbDoc
import com.spacetoscale.creatorteam.thumbnail.ThumbLayer
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class CsvImporterTest {
    @Test fun parsesTheAppTemplate() {
        val r = CsvImporter.parse(CsvImporter.TEMPLATE)
        assertEquals(1, r.metrics.size)
        val m = r.metrics[0]
        assertEquals("How Big Is The Universe?", m.title)
        assertEquals(12500L, m.views)
        assertEquals(845, m.durationSec)
        assertEquals(312, m.avgViewDurationSec)
        assertEquals(6.9, m.ctrPercent!!, 0.001)
        assertEquals(36.9, m.avgPercentViewed!!, 0.001)
        assertNotNull(m.publishedAt)
    }

    @Test fun parsesYouTubeStudioExportAndSkipsTotalRow() {
        val csv = """
            Content,Video title,Video publish time,Duration,Views,Watch time (hours),Subscribers,Impressions,Impressions click-through rate (%),Average view duration,Average percentage viewed (%)
            Total,,,,"15,000",2000.5,150,300000,5.1,0:04:10,33.2
            abc123,"Black Holes, Explained",Nov 2 2026,754,"10,000",1500.2,100,200000,5.5,0:05:01,40.1
            def456,Saturn's Rings,2026-10-01,600,5000,500.3,50,100000,4.2,0:03:20,30.0
        """.trimIndent()
        val r = CsvImporter.parse(csv)
        assertEquals(2, r.metrics.size)
        assertEquals(1, r.skipped)
        val first = r.metrics[0]
        assertEquals("Black Holes, Explained", first.title)
        assertEquals("abc123", first.youtubeId)
        assertEquals(10000L, first.views)
        assertEquals(301, first.avgViewDurationSec)
        assertEquals(5.5, first.ctrPercent!!, 0.001)
    }

    @Test fun reportsMissingColumns() {
        val r = CsvImporter.parse("name,count\nfoo,1\n")
        assertTrue(r.metrics.isEmpty())
        assertTrue(r.problems.first().contains("Views"))
    }

    @Test fun timeFormats() {
        assertEquals(754, CsvImporter.seconds("754"))
        assertEquals(754, CsvImporter.seconds("12:34"))
        assertEquals(3723, CsvImporter.seconds("1:02:03"))
        assertNull(CsvImporter.seconds("abc"))
        assertNotNull(CsvImporter.date("2026-11-02T10:00:00Z"))
        assertNotNull(CsvImporter.date("02/11/2026"))
        assertNull(CsvImporter.date("not a date"))
    }

    @Test fun csvParserHandlesQuotesAndNewlines() {
        val rows = CsvImporter.parseCsv("a,b\n\"x, y\",\"say \"\"hi\"\"\nthere\"\n")
        assertEquals(listOf("x, y", "say \"hi\"\nthere"), rows[1])
    }
}

class TextToolsTest {
    @Test fun countsWordsAndSpokenTime() {
        assertEquals(5, TextTools.wordCount("The universe is very big."))
        assertEquals(0, TextTools.wordCount("   "))
        val words = (1..140).joinToString(" ") { "word" }
        assertEquals(60, TextTools.spokenSeconds(words))
    }

    @Test fun titleChecks() {
        val good = TextTools.checkTitle("Why the Universe Is 93 Billion Light Years Wide")
        assertTrue(TextTools.titleScore(good) >= 80)
        val shouting = TextTools.checkTitle("THE UNIVERSE IS HUGE!!")
        assertFalse(shouting.first { it.label == "Not shouting" }.passed)
        assertFalse(shouting.first { it.label == "Clean punctuation" }.passed)
        val withKeyword = TextTools.checkTitle("How big is a black hole really?", "black hole")
        assertTrue(withKeyword.last().passed)
    }

    @Test fun chaptersStartAtZero() {
        val scenes = listOf(
            SceneEntity(productionId = 1, orderIndex = 0, title = "Intro", durationSec = 30),
            SceneEntity(productionId = 1, orderIndex = 1, title = "The Sun", durationSec = 95),
            SceneEntity(productionId = 1, orderIndex = 2, title = "The Galaxy", durationSec = 60),
        )
        val ch = TextTools.chapters(scenes).lines()
        assertTrue(ch.first().startsWith("0:00"))
        assertTrue(ch.any { it.startsWith("0:30") && it.contains("The Sun") })
        assertTrue(ch.any { it.startsWith("2:05") && it.contains("The Galaxy") })
    }

    @Test fun parsesScenesFromAiReplyWithProse() {
        val reply = "Here is your storyboard:\n```json\n[{\"title\":\"Cold open\",\"durationSec\":20,\"visuals\":\"Earth from orbit\",\"narration\":\"Look up.\"},{\"title\":\"Scale\",\"duration\":\"45 seconds\"}]\n```\nEnjoy!"
        val scenes = TextTools.parseScenes(reply, 7)!!
        assertEquals(2, scenes.size)
        assertEquals("Cold open", scenes[0].title)
        assertEquals(20, scenes[0].durationSec)
        assertEquals(45, scenes[1].durationSec)
        assertEquals(7L, scenes[1].productionId)
        assertNull(TextTools.parseScenes("no json here", 1))
    }

    @Test fun ideasFallBackToBulletLines() {
        val ideas = TextTools.parseIdeas("1. What if the Moon disappeared tomorrow?\n- The loneliest planet in the galaxy\nok")
        assertEquals(2, ideas.size)
        assertEquals("What if the Moon disappeared tomorrow?", ideas[0].title)
    }
}

class PerformanceAnalyzerTest {
    private fun video(title: String, views: Long, ctr: Double? = null, apv: Double? = null, likes: Long? = null, subs: Long? = null) =
        VideoMetricEntity(title = title, views = views, ctrPercent = ctr, avgPercentViewed = apv, likes = likes, subscribersGained = subs, durationSec = 600)

    @Test fun missingNumbersAreNotInvented() {
        val m = video("Only views", 1000)
        val r = PerformanceAnalyzer.analyse(m, listOf(m))
        val ctr = r.insights.firstOrNull { it.name.contains("click", true) || it.name.contains("CTR", true) }
        if (ctr != null) assertEquals(Rating.UNKNOWN, ctr.rating)
        assertNull(PerformanceAnalyzer.engagementRate(m))
    }

    @Test fun ratesStrongAndWeakVideos() {
        val strong = video("Strong", 50_000, ctr = 9.0, apv = 55.0, likes = 3000, subs = 400)
        val weak = video("Weak", 800, ctr = 1.5, apv = 15.0, likes = 5, subs = 0)
        val all = listOf(strong, weak, video("Mid", 5000, 4.5, 35.0, 200, 20))
        val rs = PerformanceAnalyzer.analyse(strong, all)
        val rw = PerformanceAnalyzer.analyse(weak, all)
        assertTrue((rs.score ?: 0) > (rw.score ?: 100))
        assertTrue(rw.recommendations.isNotEmpty())
    }

    @Test fun channelReportUsesMedian() {
        val list = listOf(video("a", 100), video("b", 1000), video("c", 10_000))
        val c = PerformanceAnalyzer.channel(list)
        assertEquals(3, c.videoCount)
        assertEquals(11_100L, c.totalViews)
        assertEquals(1000L, c.medianViews)
        assertEquals("c", c.best?.title)
    }

    @Test fun medianOfEmptyIsNull() {
        assertNull(PerformanceAnalyzer.median(emptyList()))
        assertEquals(2.5, PerformanceAnalyzer.median(listOf(1.0, 2.0, 3.0, 4.0))!!, 0.0)
    }
}

class ChunkTextTest {
    @Test fun shortTextIsOneChunk() {
        assertEquals(listOf("Hello there."), MediaRepository.chunkText("  Hello there. ", 100))
        assertTrue(MediaRepository.chunkText("   ", 100).isEmpty())
    }

    @Test fun longTextSplitsAtSentencesWithinLimit() {
        val text = (1..60).joinToString(" ") { "Sentence number $it is about space." }
        val chunks = MediaRepository.chunkText(text, 200)
        assertTrue(chunks.size > 1)
        assertTrue(chunks.all { it.length <= 200 })
        assertTrue(chunks.all { it.endsWith(".") })
        assertEquals(TextTools.wordCount(text), chunks.sumOf { TextTools.wordCount(it) })
    }

    @Test fun overlongSentenceIsHardSplit() {
        val chunks = MediaRepository.chunkText("a".repeat(450), 200)
        assertEquals(listOf(200, 200, 50), chunks.map { it.length })
    }
}

class ThumbDocTest {
    @Test fun layerOperations() {
        val a = ThumbLayer(type = LayerType.TEXT, text = "A")
        val b = ThumbLayer(type = LayerType.TEXT, text = "B")
        var doc = ThumbDoc(layers = listOf(a, b))
        doc = doc.move(a.id, 1)
        assertEquals(listOf("B", "A"), doc.layers.map { it.text })
        doc = doc.duplicate(b.id)
        assertEquals(3, doc.layers.size)
        assertTrue(doc.layers.last().id != b.id)
        doc = doc.update(a.id) { it.copy(text = "AA") }.remove(b.id)
        assertEquals(listOf("AA", "B"), doc.layers.map { it.text })
    }

    @Test fun presetsUseTheTitle() {
        for (p in listOf("centre", "left", "question", "badge")) {
            val d = ThumbDoc.preset(p, "HOW BIG?")
            assertTrue(p, d.layers.any { it.text == "HOW BIG?" })
        }
    }
}
