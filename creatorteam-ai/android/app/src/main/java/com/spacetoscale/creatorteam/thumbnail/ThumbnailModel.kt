package com.spacetoscale.creatorteam.thumbnail

import kotlinx.serialization.Serializable
import java.util.UUID

/** YouTube's recommended thumbnail size. */
const val THUMB_WIDTH = 1280
const val THUMB_HEIGHT = 720

enum class BackgroundKind { TEMPLATE, GRADIENT, SOLID, IMAGE }
enum class LayerType { TEXT, IMAGE, SHAPE }
enum class ShapeKind(val label: String) { RECT("Box"), ROUNDED("Rounded box"), CIRCLE("Circle"), ARROW("Arrow"), GLOW("Glow"), LINE("Underline") }
enum class ThumbFont(val label: String) { GROTESK("Space Grotesk"), SANS("Sans"), CONDENSED("Condensed"), SERIF("Serif"), MONO("Mono") }

/** Procedural space backgrounds drawn on the phone (no image service needed). */
enum class SpaceTemplate(val label: String) {
    NEBULA("Nebula"),
    DEEP_FIELD("Deep field"),
    PLANET_HORIZON("Planet horizon"),
    GALAXY("Spiral galaxy"),
    ECLIPSE("Eclipse"),
    RED_PLANET("Red planet"),
    AURORA("Aurora"),
    BLACK_HOLE("Black hole"),
}

@Serializable
data class ThumbBackground(
    val kind: BackgroundKind = BackgroundKind.TEMPLATE,
    val template: SpaceTemplate = SpaceTemplate.NEBULA,
    val color1: Long = 0xFF0A1030,
    val color2: Long = 0xFF8B5CF6,
    val angle: Float = 35f,
    val imagePath: String? = null,
    /** 0 = untouched, 0.8 = very dark. Helps text stand out on busy images. */
    val dim: Float = 0f,
    val vignette: Boolean = true,
    val seed: Int = 7,
    val hue: Float = 0f,
)

@Serializable
data class ThumbLayer(
    val id: String = UUID.randomUUID().toString(),
    val type: LayerType,
    /** Centre position as a fraction of the canvas (0..1). */
    val x: Float = 0.5f,
    val y: Float = 0.5f,
    val scale: Float = 1f,
    val rotation: Float = 0f,
    val opacity: Float = 1f,
    val visible: Boolean = true,
    // Text
    val text: String = "",
    /** Font size in pixels on the 1280×720 canvas. */
    val fontSize: Float = 110f,
    val font: ThumbFont = ThumbFont.GROTESK,
    val bold: Boolean = true,
    val italic: Boolean = false,
    val uppercase: Boolean = true,
    val color: Long = 0xFFFFFFFF,
    val outlineColor: Long = 0xFF000000,
    val outlineWidth: Float = 10f,
    val shadow: Boolean = true,
    val highlightColor: Long? = null,
    val letterSpacing: Float = 0f,
    /** Maximum text width as a fraction of the canvas before wrapping. */
    val maxWidth: Float = 0.62f,
    val align: Int = 0, // 0 = centre, -1 = left, 1 = right
    // Image
    val imagePath: String? = null,
    /** Image or shape width as a fraction of the canvas width. */
    val width: Float = 0.35f,
    /** Shape height as a fraction of the canvas height. */
    val height: Float = 0.2f,
    val borderColor: Long? = null,
    val borderWidth: Float = 0f,
    val circleCrop: Boolean = false,
    val glow: Boolean = false,
    // Shape
    val shape: ShapeKind = ShapeKind.RECT,
    val fillColor: Long = 0xFFF59E0B,
) {
    val label: String
        get() = when (type) {
            LayerType.TEXT -> text.lineSequence().firstOrNull()?.take(24)?.ifBlank { null } ?: "Text"
            LayerType.IMAGE -> "Image"
            LayerType.SHAPE -> shape.label
        }
}

@Serializable
data class ThumbDoc(
    val background: ThumbBackground = ThumbBackground(),
    val layers: List<ThumbLayer> = emptyList(),
) {
    fun update(id: String, f: (ThumbLayer) -> ThumbLayer) = copy(layers = layers.map { if (it.id == id) f(it) else it })
    fun remove(id: String) = copy(layers = layers.filterNot { it.id == id })
    fun move(id: String, delta: Int): ThumbDoc {
        val i = layers.indexOfFirst { it.id == id }
        val j = (i + delta).coerceIn(0, layers.lastIndex)
        if (i < 0 || i == j) return this
        val l = layers.toMutableList()
        val item = l.removeAt(i)
        l.add(j, item)
        return copy(layers = l)
    }
    fun duplicate(id: String): ThumbDoc {
        val src = layers.firstOrNull { it.id == id } ?: return this
        val copy = src.copy(id = UUID.randomUUID().toString(), x = (src.x + 0.04f).coerceAtMost(0.95f), y = (src.y + 0.04f).coerceAtMost(0.95f))
        return copy(layers = layers + copy)
    }

    companion object {
        /** Starting layouts for space thumbnails. */
        fun preset(name: String, title: String): ThumbDoc {
            val headline = title.ifBlank { "THE EDGE OF THE UNIVERSE" }
            return when (name) {
                "left" -> ThumbDoc(
                    background = ThumbBackground(template = SpaceTemplate.PLANET_HORIZON, seed = 11),
                    layers = listOf(
                        ThumbLayer(type = LayerType.TEXT, text = headline, x = 0.32f, y = 0.5f, fontSize = 104f, maxWidth = 0.55f, align = -1),
                        ThumbLayer(type = LayerType.SHAPE, shape = ShapeKind.LINE, x = 0.2f, y = 0.8f, width = 0.3f, height = 0.02f, fillColor = 0xFF22D3EE),
                    ),
                )
                "question" -> ThumbDoc(
                    background = ThumbBackground(template = SpaceTemplate.BLACK_HOLE, seed = 3),
                    layers = listOf(
                        ThumbLayer(type = LayerType.TEXT, text = headline, x = 0.5f, y = 0.2f, fontSize = 92f, maxWidth = 0.85f),
                        ThumbLayer(type = LayerType.TEXT, text = "?", x = 0.84f, y = 0.66f, fontSize = 300f, color = 0xFFF59E0B, outlineWidth = 14f),
                    ),
                )
                "badge" -> ThumbDoc(
                    background = ThumbBackground(template = SpaceTemplate.GALAXY, seed = 21),
                    layers = listOf(
                        ThumbLayer(type = LayerType.SHAPE, shape = ShapeKind.ROUNDED, x = 0.2f, y = 0.16f, width = 0.26f, height = 0.13f, fillColor = 0xFFEF4444),
                        ThumbLayer(type = LayerType.TEXT, text = "NEW", x = 0.2f, y = 0.16f, fontSize = 64f, outlineWidth = 0f, shadow = false),
                        ThumbLayer(type = LayerType.TEXT, text = headline, x = 0.5f, y = 0.72f, fontSize = 100f, maxWidth = 0.9f),
                    ),
                )
                else -> ThumbDoc(
                    background = ThumbBackground(template = SpaceTemplate.NEBULA, seed = 7),
                    layers = listOf(ThumbLayer(type = LayerType.TEXT, text = headline, x = 0.5f, y = 0.5f, fontSize = 112f, maxWidth = 0.8f)),
                )
            }
        }
    }
}
