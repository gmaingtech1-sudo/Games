package com.spacetoscale.creatorteam.thumbnail

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BlurMaskFilter
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.os.Build
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import android.util.LruCache
import androidx.core.content.res.ResourcesCompat
import com.spacetoscale.creatorteam.R
import java.io.File
import java.util.Locale
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.random.Random

/**
 * Draws a [ThumbDoc]. The editor preview and the exported PNG both use this,
 * so what you see is exactly what you export. Coordinates are laid out on a
 * 1280×720 canvas and scaled to whatever size is being drawn.
 */
class ThumbnailRenderer(private val context: Context) {
    private val images = object : LruCache<String, Bitmap>(48 * 1024 * 1024) {
        override fun sizeOf(key: String, value: Bitmap) = value.byteCount
    }
    private val fonts = mutableMapOf<String, Typeface>()

    fun image(path: String?): Bitmap? {
        if (path.isNullOrBlank()) return null
        images.get(path)?.let { return it }
        val file = File(path)
        if (!file.exists()) return null
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(path, bounds)
        var sample = 1
        while (bounds.outWidth / (sample * 2) >= 1600 || bounds.outHeight / (sample * 2) >= 1600) sample *= 2
        val bmp = BitmapFactory.decodeFile(path, BitmapFactory.Options().apply { inSampleSize = sample }) ?: return null
        images.put(path, bmp)
        return bmp
    }

    fun typeface(font: ThumbFont, bold: Boolean, italic: Boolean): Typeface {
        val key = "$font-$bold-$italic"
        return synchronized(fonts) { fonts.getOrPut(key) {
            val style = when {
                bold && italic -> Typeface.BOLD_ITALIC
                bold -> Typeface.BOLD
                italic -> Typeface.ITALIC
                else -> Typeface.NORMAL
            }
            when (font) {
                ThumbFont.GROTESK -> {
                    val base = runCatching {
                        ResourcesCompat.getFont(context, if (bold) R.font.space_grotesk_bold else R.font.space_grotesk_medium)
                    }.getOrNull() ?: Typeface.SANS_SERIF
                    if (italic) Typeface.create(base, Typeface.ITALIC) else base
                }
                ThumbFont.SANS -> Typeface.create(Typeface.SANS_SERIF, style)
                ThumbFont.CONDENSED -> Typeface.create("sans-serif-condensed", style)
                ThumbFont.SERIF -> Typeface.create(Typeface.SERIF, style)
                ThumbFont.MONO -> Typeface.create(Typeface.MONOSPACE, style)
            }
        } }
    }

    /** Renders the document at 1280×720 (or another size) into a new bitmap. */
    fun render(doc: ThumbDoc, width: Int = THUMB_WIDTH, height: Int = THUMB_HEIGHT): Bitmap {
        val bmp = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
        draw(Canvas(bmp), doc, width.toFloat(), height.toFloat())
        return bmp
    }

    fun draw(canvas: Canvas, doc: ThumbDoc, width: Float, height: Float, skipLayerId: String? = null) {
        canvas.save()
        canvas.clipRect(0f, 0f, width, height)
        val s = width / THUMB_WIDTH
        canvas.scale(s, s)
        drawBackground(canvas, doc.background)
        for (layer in doc.layers) {
            if (!layer.visible || layer.id == skipLayerId) continue
            drawLayer(canvas, layer)
        }
        canvas.restore()
    }

    // ---- Background -------------------------------------------------------

    private fun drawBackground(c: Canvas, bg: ThumbBackground) {
        val w = THUMB_WIDTH.toFloat()
        val h = THUMB_HEIGHT.toFloat()
        val p = Paint(Paint.ANTI_ALIAS_FLAG)
        when (bg.kind) {
            BackgroundKind.SOLID -> c.drawColor(bg.color1.toInt())
            BackgroundKind.GRADIENT -> {
                val rad = Math.toRadians(bg.angle.toDouble())
                val dx = (cos(rad) * w / 2).toFloat()
                val dy = (sin(rad) * h / 2).toFloat()
                p.shader = LinearGradient(w / 2 - dx, h / 2 - dy, w / 2 + dx, h / 2 + dy, bg.color1.toInt(), bg.color2.toInt(), Shader.TileMode.CLAMP)
                c.drawRect(0f, 0f, w, h, p)
            }
            BackgroundKind.IMAGE -> {
                c.drawColor(Color.BLACK)
                image(bg.imagePath)?.let { drawCover(c, it, RectF(0f, 0f, w, h)) }
            }
            BackgroundKind.TEMPLATE -> SpaceTemplates.draw(c, bg.template, w, h, bg.seed, bg.hue)
        }
        if (bg.dim > 0f) c.drawColor(Color.argb((bg.dim.coerceIn(0f, 0.9f) * 255).toInt(), 0, 0, 0))
        if (bg.vignette) {
            p.shader = RadialGradient(w / 2, h / 2, w * 0.75f, intArrayOf(0x00000000, 0x00000000, 0x99000000.toInt()), floatArrayOf(0f, 0.55f, 1f), Shader.TileMode.CLAMP)
            c.drawRect(0f, 0f, w, h, p)
        }
    }

    private fun drawCover(c: Canvas, bmp: Bitmap, dst: RectF) {
        val scale = max(dst.width() / bmp.width, dst.height() / bmp.height)
        val sw = dst.width() / scale
        val sh = dst.height() / scale
        val sx = (bmp.width - sw) / 2
        val sy = (bmp.height - sh) / 2
        val src = Rect(sx.toInt(), sy.toInt(), (sx + sw).toInt(), (sy + sh).toInt())
        c.drawBitmap(bmp, src, dst, Paint(Paint.FILTER_BITMAP_FLAG or Paint.ANTI_ALIAS_FLAG))
    }

    // ---- Layers -----------------------------------------------------------

    private fun drawLayer(c: Canvas, l: ThumbLayer) {
        val cx = l.x * THUMB_WIDTH
        val cy = l.y * THUMB_HEIGHT
        c.save()
        c.translate(cx, cy)
        c.rotate(l.rotation)
        c.scale(l.scale, l.scale)
        val alpha = (l.opacity.coerceIn(0f, 1f) * 255).toInt()
        when (l.type) {
            LayerType.TEXT -> drawText(c, l, alpha)
            LayerType.IMAGE -> drawImage(c, l, alpha)
            LayerType.SHAPE -> drawShape(c, l, alpha)
        }
        c.restore()
    }

    fun textLayout(l: ThumbLayer): StaticLayout {
        val paint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = typeface(l.font, l.bold, l.italic)
            textSize = l.fontSize
            letterSpacing = l.letterSpacing
        }
        val text = if (l.uppercase) l.text.uppercase(Locale.UK) else l.text
        val maxW = (l.maxWidth * THUMB_WIDTH).toInt().coerceAtLeast(40)
        val measured = text.lines().maxOfOrNull { paint.measureText(it) }?.toInt() ?: 0
        val width = min(maxW, measured + 2).coerceAtLeast(1)
        val align = when (l.align) { -1 -> Layout.Alignment.ALIGN_NORMAL; 1 -> Layout.Alignment.ALIGN_OPPOSITE; else -> Layout.Alignment.ALIGN_CENTER }
        return if (Build.VERSION.SDK_INT >= 23) {
            StaticLayout.Builder.obtain(text, 0, text.length, paint, width).setAlignment(align).setLineSpacing(0f, 0.92f).setIncludePad(false).build()
        } else {
            @Suppress("DEPRECATION")
            StaticLayout(text, paint, width, align, 0.92f, 0f, false)
        }
    }

    /** Size of a layer on the 1280×720 canvas before scale and rotation, for hit testing. */
    fun layerSize(l: ThumbLayer): Pair<Float, Float> = when (l.type) {
        LayerType.TEXT -> {
            val layout = textLayout(l)
            (layout.width + l.outlineWidth * 2).toFloat() to (layout.height + l.outlineWidth * 2).toFloat()
        }
        LayerType.IMAGE -> {
            val w = l.width * THUMB_WIDTH
            val bmp = image(l.imagePath)
            val h = if (l.circleCrop || bmp == null) w else w * bmp.height / bmp.width
            w to h
        }
        LayerType.SHAPE -> l.width * THUMB_WIDTH to l.height * THUMB_HEIGHT
    }

    private fun drawText(c: Canvas, l: ThumbLayer, alpha: Int) {
        if (l.text.isBlank()) return
        val layout = textLayout(l)
        val paint = layout.paint
        c.save()
        c.translate(-layout.width / 2f, -layout.height / 2f)
        l.highlightColor?.let { hc ->
            val pad = l.fontSize * 0.18f
            val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = hc.toInt(); this.alpha = alpha }
            for (i in 0 until layout.lineCount) {
                val left = layout.getLineLeft(i) - pad
                val right = layout.getLineRight(i) + pad
                val top = layout.getLineTop(i).toFloat() - pad * 0.4f
                val bottom = layout.getLineBottom(i).toFloat() + pad * 0.4f
                c.drawRoundRect(RectF(left, top, right, bottom), pad * 0.6f, pad * 0.6f, bgPaint)
            }
        }
        if (l.shadow) {
            paint.style = Paint.Style.FILL
            paint.color = Color.BLACK
            paint.alpha = (alpha * 0.75f).toInt()
            paint.setShadowLayer(l.fontSize * 0.12f, 0f, l.fontSize * 0.06f, Color.argb((alpha * 0.85f).toInt(), 0, 0, 0))
            layout.draw(c)
            paint.clearShadowLayer()
        }
        if (l.outlineWidth > 0f) {
            paint.style = Paint.Style.STROKE
            paint.strokeWidth = l.outlineWidth * 2
            paint.strokeJoin = Paint.Join.ROUND
            paint.color = l.outlineColor.toInt()
            paint.alpha = alpha
            layout.draw(c)
        }
        paint.style = Paint.Style.FILL
        paint.color = l.color.toInt()
        paint.alpha = alpha
        layout.draw(c)
        c.restore()
    }

    private fun drawImage(c: Canvas, l: ThumbLayer, alpha: Int) {
        val (w, h) = layerSize(l)
        val dst = RectF(-w / 2, -h / 2, w / 2, h / 2)
        val bmp = image(l.imagePath)
        if (bmp == null) {
            val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0x553D7BFF; style = Paint.Style.FILL }
            c.drawRoundRect(dst, 24f, 24f, p)
            return
        }
        if (l.glow) {
            val g = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = (l.borderColor ?: 0xFF22D3EE).toInt()
                this.alpha = (alpha * 0.8f).toInt()
                maskFilter = BlurMaskFilter(40f, BlurMaskFilter.Blur.NORMAL)
            }
            if (l.circleCrop) c.drawCircle(0f, 0f, w / 2 + 10, g) else c.drawRoundRect(dst, 24f, 24f, g)
        }
        c.save()
        val clip = Path().apply {
            if (l.circleCrop) addCircle(0f, 0f, w / 2, Path.Direction.CW) else addRect(dst, Path.Direction.CW)
        }
        c.clipPath(clip)
        val p = Paint(Paint.FILTER_BITMAP_FLAG or Paint.ANTI_ALIAS_FLAG).apply { this.alpha = alpha }
        if (l.circleCrop) {
            val scale = max(dst.width() / bmp.width, dst.height() / bmp.height)
            val sw = dst.width() / scale
            val sh = dst.height() / scale
            val sx = (bmp.width - sw) / 2
            val sy = (bmp.height - sh) / 2
            c.drawBitmap(bmp, Rect(sx.toInt(), sy.toInt(), (sx + sw).toInt(), (sy + sh).toInt()), dst, p)
        } else {
            c.drawBitmap(bmp, null, dst, p)
        }
        c.restore()
        if (l.borderWidth > 0f && l.borderColor != null) {
            val b = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.STROKE; strokeWidth = l.borderWidth; color = l.borderColor.toInt(); this.alpha = alpha
            }
            if (l.circleCrop) c.drawCircle(0f, 0f, w / 2, b) else c.drawRect(dst, b)
        }
    }

    private fun drawShape(c: Canvas, l: ThumbLayer, alpha: Int) {
        val w = l.width * THUMB_WIDTH
        val h = l.height * THUMB_HEIGHT
        val rect = RectF(-w / 2, -h / 2, w / 2, h / 2)
        val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = l.fillColor.toInt(); this.alpha = alpha }
        when (l.shape) {
            ShapeKind.RECT -> c.drawRect(rect, p)
            ShapeKind.ROUNDED -> c.drawRoundRect(rect, min(w, h) * 0.25f, min(w, h) * 0.25f, p)
            ShapeKind.CIRCLE -> c.drawOval(rect, p)
            ShapeKind.LINE -> c.drawRoundRect(rect, h / 2, h / 2, p)
            ShapeKind.GLOW -> {
                p.shader = RadialGradient(0f, 0f, max(w, h) / 2, intArrayOf(l.fillColor.toInt(), l.fillColor.toInt() and 0x00FFFFFF), null, Shader.TileMode.CLAMP)
                c.drawOval(rect, p)
            }
            ShapeKind.ARROW -> {
                val path = Path().apply {
                    val shaft = h * 0.36f
                    moveTo(-w / 2, -shaft / 2)
                    lineTo(w / 2 - h * 0.6f, -shaft / 2)
                    lineTo(w / 2 - h * 0.6f, -h / 2)
                    lineTo(w / 2, 0f)
                    lineTo(w / 2 - h * 0.6f, h / 2)
                    lineTo(w / 2 - h * 0.6f, shaft / 2)
                    lineTo(-w / 2, shaft / 2)
                    close()
                }
                val outline = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    style = Paint.Style.STROKE; strokeWidth = 10f; strokeJoin = Paint.Join.ROUND; color = Color.BLACK; this.alpha = alpha
                }
                c.drawPath(path, outline)
                c.drawPath(path, p)
            }
        }
    }
}

/** Seeded, procedural space scenes. The same seed always draws the same picture. */
object SpaceTemplates {
    private fun hsv(h: Float, s: Float, v: Float, a: Int = 255): Int = Color.HSVToColor(a, floatArrayOf(((h % 360) + 360) % 360, s, v))

    fun draw(c: Canvas, t: SpaceTemplate, w: Float, h: Float, seed: Int, hueShift: Float) {
        val r = Random(seed * 31 + t.ordinal)
        val p = Paint(Paint.ANTI_ALIAS_FLAG)
        fun glow(x: Float, y: Float, radius: Float, color: Int) {
            p.shader = RadialGradient(x, y, radius, intArrayOf(color, color and 0x00FFFFFF), null, Shader.TileMode.CLAMP)
            c.drawCircle(x, y, radius, p)
            p.shader = null
        }
        val baseHue = when (t) {
            SpaceTemplate.NEBULA -> 265f; SpaceTemplate.DEEP_FIELD -> 225f; SpaceTemplate.PLANET_HORIZON -> 210f
            SpaceTemplate.GALAXY -> 280f; SpaceTemplate.ECLIPSE -> 30f; SpaceTemplate.RED_PLANET -> 15f
            SpaceTemplate.AURORA -> 160f; SpaceTemplate.BLACK_HOLE -> 35f
        } + hueShift
        p.shader = LinearGradient(0f, 0f, w, h, hsv(baseHue, 0.85f, 0.12f), hsv(baseHue + 30, 0.9f, 0.04f), Shader.TileMode.CLAMP)
        c.drawRect(0f, 0f, w, h, p)
        p.shader = null

        fun stars(count: Int, maxR: Float) {
            repeat(count) {
                val x = r.nextFloat() * w
                val y = r.nextFloat() * h
                val rad = 0.4f + r.nextFloat() * r.nextFloat() * maxR
                p.color = Color.WHITE
                p.alpha = (90 + r.nextInt(165))
                c.drawCircle(x, y, rad, p)
                if (rad > maxR * 0.7f) glow(x, y, rad * 6, hsv(baseHue + r.nextFloat() * 60, 0.3f, 1f, 90))
            }
            p.alpha = 255
        }

        when (t) {
            SpaceTemplate.NEBULA, SpaceTemplate.DEEP_FIELD -> {
                val clouds = if (t == SpaceTemplate.NEBULA) 14 else 5
                repeat(clouds) {
                    glow(r.nextFloat() * w, r.nextFloat() * h, 150f + r.nextFloat() * 380f, hsv(baseHue + r.nextFloat() * 90 - 30, 0.8f, 0.9f, 40 + r.nextInt(50)))
                }
                stars(if (t == SpaceTemplate.DEEP_FIELD) 520 else 300, 2.6f)
                if (t == SpaceTemplate.DEEP_FIELD) repeat(26) {
                    val x = r.nextFloat() * w; val y = r.nextFloat() * h
                    c.save(); c.translate(x, y); c.rotate(r.nextFloat() * 180)
                    p.shader = RadialGradient(0f, 0f, 14f, intArrayOf(hsv(30f + r.nextFloat() * 200, 0.5f, 1f, 200), 0), null, Shader.TileMode.CLAMP)
                    c.drawOval(RectF(-16f, -6f, 16f, 6f), p); p.shader = null
                    c.restore()
                }
            }
            SpaceTemplate.PLANET_HORIZON, SpaceTemplate.RED_PLANET -> {
                stars(260, 2.2f)
                val planetHue = if (t == SpaceTemplate.RED_PLANET) 15f + hueShift else 205f + hueShift
                val cx = w * (0.3f + r.nextFloat() * 0.4f)
                val radius = w * 0.95f
                val cy = h + radius * 0.62f
                glow(cx, cy, radius * 1.08f, hsv(planetHue, 0.6f, 1f, 150))
                p.shader = RadialGradient(cx - radius * 0.2f, cy - radius * 0.5f, radius * 1.3f,
                    intArrayOf(hsv(planetHue, 0.55f, 0.95f), hsv(planetHue + 10, 0.8f, 0.45f), hsv(planetHue + 20, 0.9f, 0.08f)),
                    floatArrayOf(0f, 0.45f, 1f), Shader.TileMode.CLAMP)
                c.drawCircle(cx, cy, radius, p); p.shader = null
                p.style = Paint.Style.STROKE; p.strokeWidth = 4f; p.color = hsv(planetHue, 0.3f, 1f, 200)
                c.drawCircle(cx, cy, radius, p); p.style = Paint.Style.FILL
                if (t == SpaceTemplate.PLANET_HORIZON) glow(w * 0.82f, h * 0.22f, 120f, hsv(45f, 0.3f, 1f, 220))
            }
            SpaceTemplate.GALAXY -> {
                stars(220, 2f)
                val cx = w * 0.58f; val cy = h * 0.5f
                glow(cx, cy, 420f, hsv(baseHue, 0.7f, 0.8f, 70))
                for (arm in 0 until 2) {
                    for (i in 0 until 900) {
                        val tt = i / 900f
                        val angle = tt * 9.5f + arm * Math.PI.toFloat() + r.nextFloat() * 0.5f
                        val dist = tt * 520f + r.nextFloat() * 50
                        val x = cx + cos(angle) * dist
                        val y = cy + sin(angle) * dist * 0.42f
                        p.color = hsv(baseHue + tt * 120, 0.5f, 1f, (220 * (1 - tt)).toInt().coerceAtLeast(30))
                        c.drawCircle(x, y, 1f + r.nextFloat() * 2.2f * (1 - tt), p)
                    }
                }
                glow(cx, cy, 120f, hsv(45f, 0.2f, 1f, 255))
            }
            SpaceTemplate.ECLIPSE -> {
                stars(240, 2.2f)
                val cx = w * 0.68f; val cy = h * 0.48f; val rad = 190f
                glow(cx, cy, rad * 2.6f, hsv(baseHue, 0.9f, 1f, 110))
                glow(cx, cy, rad * 1.5f, hsv(baseHue + 15, 0.5f, 1f, 230))
                p.color = Color.BLACK; c.drawCircle(cx, cy, rad, p)
                p.style = Paint.Style.STROKE; p.strokeWidth = 5f; p.color = hsv(baseHue + 20, 0.25f, 1f)
                c.drawCircle(cx, cy, rad, p); p.style = Paint.Style.FILL
            }
            SpaceTemplate.AURORA -> {
                stars(260, 2.2f)
                for (band in 0 until 5) {
                    val path = Path()
                    val yBase = h * (0.25f + band * 0.08f)
                    path.moveTo(0f, h)
                    var x = 0f
                    while (x <= w) {
                        path.lineTo(x, yBase + sin(x / 140f + band + r.nextFloat() * 0.2f) * 60f)
                        x += 20f
                    }
                    path.lineTo(w, h); path.close()
                    p.shader = LinearGradient(0f, yBase - 60, 0f, yBase + 320, hsv(baseHue + band * 25, 0.8f, 1f, 90), 0, Shader.TileMode.CLAMP)
                    c.drawPath(path, p); p.shader = null
                }
                p.color = hsv(baseHue + 60, 0.6f, 0.06f)
                val ground = Path().apply {
                    moveTo(0f, h); lineTo(0f, h * 0.86f)
                    var gx = 0f
                    while (gx <= w) { lineTo(gx, h * (0.82f + r.nextFloat() * 0.06f)); gx += 60f }
                    lineTo(w, h); close()
                }
                c.drawPath(ground, p)
            }
            SpaceTemplate.BLACK_HOLE -> {
                stars(300, 2.2f)
                val cx = w * 0.62f; val cy = h * 0.5f
                c.save(); c.translate(cx, cy); c.scale(1f, 0.32f)
                for (i in 0 until 60) {
                    p.style = Paint.Style.STROKE
                    p.strokeWidth = 6f + r.nextFloat() * 8
                    p.color = hsv(baseHue - i * 0.6f, 0.85f, 1f, 30 + r.nextInt(60))
                    c.drawCircle(0f, 0f, 170f + i * 6f, p)
                }
                c.restore(); p.style = Paint.Style.FILL
                glow(cx, cy, 240f, hsv(baseHue, 0.8f, 1f, 160))
                p.color = Color.BLACK; c.drawCircle(cx, cy, 150f, p)
                p.style = Paint.Style.STROKE; p.strokeWidth = 6f; p.color = hsv(baseHue + 10, 0.4f, 1f, 230)
                c.drawCircle(cx, cy, 152f, p); p.style = Paint.Style.FILL
                c.save(); c.translate(cx, cy); c.scale(1f, 0.3f)
                p.style = Paint.Style.STROKE; p.strokeWidth = 18f; p.color = hsv(baseHue + 15, 0.6f, 1f, 220)
                c.drawArc(RectF(-330f, -330f, 330f, 330f), 0f, 180f, false, p)
                p.style = Paint.Style.FILL
                c.restore()
            }
        }
    }
}
