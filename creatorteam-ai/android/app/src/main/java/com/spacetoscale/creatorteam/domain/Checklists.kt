package com.spacetoscale.creatorteam.domain

import com.spacetoscale.creatorteam.data.db.ChecklistItemEntity

object Checklists {
    const val PRODUCTION = "production"
    const val UPLOAD = "upload"

    private fun productionTemplate(length: VideoLength): List<Pair<String, String>> = buildList {
        add("Pre-production" to "Topic chosen and checked against existing videos")
        add("Pre-production" to "Research done; every fact has a source noted")
        add("Pre-production" to "Title and thumbnail concept agreed before scripting")
        add("Pre-production" to "Script written by ChatGPT and reviewed by Claude")
        add("Pre-production" to "Script approved by you")
        add("Pre-production" to "Storyboard complete with timings")
        add("Production" to "Narration recorded or generated (British English voice)")
        add("Production" to "Footage and images gathered, with licences and credits noted")
        add("Production" to "Music chosen and licence checked")
        if (!length.isShort) add("Production" to "B-roll and graphics for every scene")
        add("Post-production" to "Rough cut assembled following the storyboard")
        add("Post-production" to "Hook works in the first 15 seconds")
        if (!length.isShort) add("Post-production" to "Pattern interrupts every 30–60 seconds")
        add("Post-production" to "Sound mixed: narration clear, music ducked, around -14 LUFS")
        add("Post-production" to "Captions/subtitles added")
        add("Post-production" to "Colour grade and titles finished")
        add("Post-production" to if (length.isShort) "Exported vertical 1080×1920" else "Exported 4K or 1080p, 16:9")
        add("Review" to "Watched start to finish on a phone")
        add("Review" to "Facts double-checked")
    }

    private val uploadTemplate = listOf(
        "Packaging" to "Title final (under 70 characters, honest)",
        "Packaging" to "Thumbnail 1280×720, under 2 MB, readable at small size",
        "Packaging" to "Thumbnail test variants prepared",
        "Details" to "Description: strong first two lines with main keyword",
        "Details" to "Chapters with timestamps from 0:00",
        "Details" to "Sources and credits in the description",
        "Details" to "Tags added (under 500 characters)",
        "Details" to "Hashtags (3–5)",
        "Details" to "Category and language set",
        "Details" to "Audience set (made for kids or not)",
        "Details" to "Altered or synthetic content disclosure set if AI visuals or voices look real",
        "Engagement" to "End screen pointing to a related video",
        "Engagement" to "Cards at relevant moments",
        "Engagement" to "Added to a playlist",
        "Engagement" to "Captions checked",
        "Publishing" to "Visibility and schedule time set",
        "Publishing" to "Pinned comment with a question ready",
        "Publishing" to "Community post / Short teaser planned",
        "After release" to "Replied to comments in the first hour",
        "After release" to "Checked CTR and retention after 48 hours",
    )

    fun production(productionId: Long, length: VideoLength) = productionTemplate(length).mapIndexed { i, (cat, text) ->
        ChecklistItemEntity(ownerType = PRODUCTION, ownerId = productionId, orderIndex = i, category = cat, text = text)
    }

    fun upload(projectId: Long) = uploadTemplate.mapIndexed { i, (cat, text) ->
        ChecklistItemEntity(ownerType = UPLOAD, ownerId = projectId, orderIndex = i, category = cat, text = text)
    }
}
