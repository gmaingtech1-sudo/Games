package com.spacetoscale.creatorteam.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.BarChart
import androidx.compose.material.icons.outlined.TableRows
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.spacetoscale.creatorteam.ui.theme.SpaceColors
import java.util.Locale
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt

data class ChartPoint(val label: String, val value: Double)

/**
 * Chart colours, validated for colour-blind separation and 3:1 contrast on the
 * app's navy card surface (#0E1538). Text never uses these; marks do.
 */
object ChartColors {
    val Series1 = Color(0xFF338CED)
    val Series2 = Color(0xFFE76624)
    val Series3 = Color(0xFF00A888)
    val Grid = Color(0xFF1E2858)
    val Baseline = Color(0xFF3A4785)
}

/** Clean axis numbers: 0 / 1,000 / 2,000 below 10K, compact (10K, 1.2M) from there. */
fun axisNumber(v: Double, compactFrom: Double = 10_000.0): String {
    val a = abs(v)
    return when {
        a >= compactFrom && a >= 1_000_000 -> trimZero(v / 1_000_000) + "M"
        a >= compactFrom -> trimZero(v / 1_000) + "K"
        a == floor(a) -> String.format(Locale.UK, "%,d", v.toLong())
        else -> String.format(Locale.UK, "%.1f", v)
    }
}

private fun trimZero(v: Double) = if (abs(v - v.roundToInt()) < 0.05) v.roundToInt().toString() else String.format(Locale.UK, "%.1f", v)

private fun niceStep(range: Double, ticks: Int): Double {
    if (range <= 0) return 1.0
    val raw = range / ticks
    val mag = 10.0.pow(floor(log10(raw)))
    val n = raw / mag
    val nice = when { n <= 1 -> 1.0; n <= 2 -> 2.0; n <= 2.5 -> 2.5; n <= 5 -> 5.0; else -> 10.0 }
    return nice * mag
}

private class Scale(val min: Double, val max: Double, val step: Double) {
    val ticks: List<Double> get() = generateSequence(min) { it + step }.takeWhile { it <= max + step / 1000 }.toList()
}

private fun scaleFor(values: List<Double>, integer: Boolean): Scale {
    val lo = min(0.0, values.minOrNull() ?: 0.0)
    val hi = max(0.0, values.maxOrNull() ?: 0.0)
    val span = if (hi - lo <= 0) 1.0 else hi - lo
    var step = niceStep(span, 4)
    if (integer && step < 1) step = 1.0
    return Scale(floor(lo / step) * step, max(ceil(hi / step) * step, step), step)
}

/**
 * A card with a chart and a one-tap switch to the same numbers as a table,
 * so no value is only reachable through the chart.
 */
@Composable
fun ChartCard(
    title: String,
    points: List<ChartPoint>,
    format: (Double) -> String,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    tableHeader: Pair<String, String> = "Date" to "Value",
    chart: @Composable () -> Unit,
) {
    var table by rememberSaveable(title) { mutableStateOf(false) }
    SpaceCard(modifier) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(title, style = MaterialTheme.typography.titleSmall)
                if (subtitle != null) Muted(subtitle)
            }
            IconButton(onClick = { table = !table }) {
                Icon(if (table) Icons.Outlined.BarChart else Icons.Outlined.TableRows, if (table) "Show chart" else "Show as table", tint = SpaceColors.TextMuted)
            }
        }
        Spacer(Modifier.height(6.dp))
        if (table) DataTable(points, format, tableHeader) else chart()
    }
}

@Composable
fun DataTable(points: List<ChartPoint>, format: (Double) -> String, header: Pair<String, String>) {
    Column {
        Row(Modifier.fillMaxWidth().padding(vertical = 4.dp)) {
            Text(header.first, style = MaterialTheme.typography.labelMedium, color = SpaceColors.TextMuted, modifier = Modifier.weight(1f))
            Text(header.second, style = MaterialTheme.typography.labelMedium, color = SpaceColors.TextMuted)
        }
        val rows = if (points.size > 120) points.takeLast(120) else points
        for (p in rows.asReversed()) {
            Row(Modifier.fillMaxWidth().padding(vertical = 3.dp)) {
                Text(p.label, style = MaterialTheme.typography.bodySmall, color = SpaceColors.Text, modifier = Modifier.weight(1f))
                Text(format(p.value), style = MaterialTheme.typography.bodySmall.copy(fontFeatureSettings = "tnum"), color = SpaceColors.Text)
            }
        }
        if (points.size > 120) Muted("Showing the latest 120 rows.")
    }
}

/** The readout above a chart: the selected value (strong) and its label. */
@Composable
private fun Readout(point: ChartPoint?, fallback: String, format: (Double) -> String, color: Color) {
    Row(Modifier.fillMaxWidth().height(26.dp), verticalAlignment = Alignment.CenterVertically) {
        if (point != null) {
            Box(Modifier.width(12.dp).height(2.dp).background(color))
            Spacer(Modifier.width(6.dp))
            Text(format(point.value), style = MaterialTheme.typography.titleSmall, color = SpaceColors.Text)
            Spacer(Modifier.width(6.dp))
            Text(point.label, style = MaterialTheme.typography.bodySmall, color = SpaceColors.TextMuted, maxLines = 1, overflow = TextOverflow.Ellipsis)
        } else {
            Text(fallback, style = MaterialTheme.typography.bodySmall, color = SpaceColors.TextMuted, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
    }
}

private fun describe(points: List<ChartPoint>, format: (Double) -> String): String {
    if (points.isEmpty()) return "No data"
    val maxP = points.maxBy { it.value }
    val minP = points.minBy { it.value }
    return "${points.size} values from ${points.first().label} to ${points.last().label}. Highest ${format(maxP.value)} on ${maxP.label}, lowest ${format(minP.value)} on ${minP.label}."
}

private class Plot(val left: Float, val top: Float, val right: Float, val bottom: Float) {
    val width get() = right - left
    val height get() = bottom - top
}

private fun DrawScope.axes(
    scale: Scale,
    plot: Plot,
    yOf: (Double) -> Float,
    labels: List<Pair<Float, String>>,
    measurer: androidx.compose.ui.text.TextMeasurer,
    tickStyle: TextStyle,
) {
    for (t in scale.ticks) {
        val y = yOf(t)
        drawLine(if (t == 0.0) ChartColors.Baseline else ChartColors.Grid, Offset(plot.left, y), Offset(plot.right, y), strokeWidth = 1.dp.toPx())
        val layout = measurer.measure(axisNumber(t), tickStyle)
        drawText(layout, topLeft = Offset(plot.left - layout.size.width - 6.dp.toPx(), y - layout.size.height / 2f))
    }
    for ((x, text) in labels) {
        val layout = measurer.measure(text, tickStyle)
        val lx = (x - layout.size.width / 2f).coerceIn(plot.left, size.width - layout.size.width)
        drawText(layout, topLeft = Offset(lx, plot.bottom + 4.dp.toPx()))
    }
}

private fun xLabels(points: List<ChartPoint>, xOf: (Int) -> Float): List<Pair<Float, String>> {
    if (points.isEmpty()) return emptyList()
    val idx = if (points.size <= 2) points.indices.toList() else listOf(0, points.size / 2, points.lastIndex)
    return idx.distinct().map { xOf(it) to points[it].label }
}

/** A 2px line over a 10% area wash. Drag or tap to move the crosshair. */
@Composable
fun LineChart(
    points: List<ChartPoint>,
    format: (Double) -> String,
    modifier: Modifier = Modifier,
    color: Color = ChartColors.Series1,
    height: Dp = 180.dp,
    area: Boolean = true,
    integer: Boolean = true,
    fallback: String = "Tap or drag across the chart to read values",
) {
    var selected by remember(points) { mutableIntStateOf(-1) }
    val measurer = rememberTextMeasurer()
    val tickStyle = TextStyle(color = SpaceColors.TextMuted, fontSize = 11.sp, fontFeatureSettings = "tnum")
    val scale = remember(points) { scaleFor(points.map { it.value }, integer) }
    Column(modifier) {
        Readout(points.getOrNull(selected), fallback, format, color)
        BoxWithConstraints(Modifier.fillMaxWidth().height(height)) {
            val gutter = remember(scale) { scale.ticks.maxOf { measurer.measure(axisNumber(it), tickStyle).size.width } }
            Canvas(
                Modifier.fillMaxWidth().height(height)
                    .semantics { contentDescription = describe(points, format) }
                    .pointerInput(points) {
                        fun pick(x: Float) {
                            if (points.isEmpty()) return
                            val left = gutter + 8.dp.toPx()
                            val w = size.width - left - 4.dp.toPx()
                            selected = if (points.size == 1) 0 else (((x - left) / w) * (points.size - 1)).roundToInt().coerceIn(0, points.lastIndex)
                        }
                        detectTapGestures { pick(it.x) }
                    }
                    .pointerInput(points) {
                        detectHorizontalDragGestures(onDragStart = { o ->
                            val left = gutter + 8.dp.toPx(); val w = size.width - left - 4.dp.toPx()
                            if (points.isNotEmpty()) selected = (((o.x - left) / w) * (points.size - 1)).roundToInt().coerceIn(0, points.lastIndex)
                        }) { change, _ ->
                            val left = gutter + 8.dp.toPx(); val w = size.width - left - 4.dp.toPx()
                            if (points.isNotEmpty()) selected = (((change.position.x - left) / w) * (points.size - 1)).roundToInt().coerceIn(0, points.lastIndex)
                        }
                    },
            ) {
                val plot = Plot(gutter + 8.dp.toPx(), 6.dp.toPx(), size.width - 4.dp.toPx(), size.height - 20.dp.toPx())
                val yOf = { v: Double -> (plot.bottom - ((v - scale.min) / (scale.max - scale.min)) * plot.height).toFloat() }
                val xOf = { i: Int -> if (points.size <= 1) plot.left + plot.width / 2 else plot.left + plot.width * i / (points.size - 1) }
                axes(scale, plot, yOf, xLabels(points, xOf), measurer, tickStyle)
                if (points.isEmpty()) return@Canvas
                val line = Path()
                points.forEachIndexed { i, p -> if (i == 0) line.moveTo(xOf(i), yOf(p.value)) else line.lineTo(xOf(i), yOf(p.value)) }
                if (area && points.size > 1) {
                    val fill = Path().apply {
                        addPath(line)
                        lineTo(xOf(points.lastIndex), yOf(max(scale.min, 0.0)))
                        lineTo(xOf(0), yOf(max(scale.min, 0.0)))
                        close()
                    }
                    drawPath(fill, color.copy(alpha = 0.10f))
                }
                drawPath(line, color, style = Stroke(width = 2.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
                val endIndex = if (selected in points.indices) selected else points.lastIndex
                if (selected in points.indices) {
                    val x = xOf(selected)
                    drawLine(SpaceColors.TextMuted, Offset(x, plot.top), Offset(x, plot.bottom), strokeWidth = 1.dp.toPx())
                }
                val cx = xOf(endIndex); val cy = yOf(points[endIndex].value)
                drawCircle(SpaceColors.Surface, radius = 6.dp.toPx(), center = Offset(cx, cy))
                drawCircle(color, radius = 4.dp.toPx(), center = Offset(cx, cy))
            }
        }
    }
}

/** Columns ≤ 24dp wide with 4dp rounded data-ends, square at the baseline. Supports negative values. */
@Composable
fun ColumnChart(
    points: List<ChartPoint>,
    format: (Double) -> String,
    modifier: Modifier = Modifier,
    color: Color = ChartColors.Series1,
    height: Dp = 170.dp,
    integer: Boolean = true,
    fallback: String = "Tap a column to read its value",
) {
    var selected by remember(points) { mutableIntStateOf(-1) }
    val measurer = rememberTextMeasurer()
    val tickStyle = TextStyle(color = SpaceColors.TextMuted, fontSize = 11.sp, fontFeatureSettings = "tnum")
    val scale = remember(points) { scaleFor(points.map { it.value }, integer) }
    Column(modifier) {
        Readout(points.getOrNull(selected), fallback, format, color)
        val gutter = remember(scale) { scale.ticks.maxOf { measurer.measure(axisNumber(it), tickStyle).size.width } }
        Canvas(
            Modifier.fillMaxWidth().height(height)
                .semantics { contentDescription = describe(points, format) }
                .pointerInput(points) {
                    detectTapGestures { o ->
                        val left = gutter + 8.dp.toPx(); val w = size.width - left - 4.dp.toPx()
                        if (points.isNotEmpty()) selected = (((o.x - left) / w) * points.size).toInt().coerceIn(0, points.lastIndex)
                    }
                }
                .pointerInput(points) {
                    detectHorizontalDragGestures { change, _ ->
                        val left = gutter + 8.dp.toPx(); val w = size.width - left - 4.dp.toPx()
                        if (points.isNotEmpty()) selected = (((change.position.x - left) / w) * points.size).toInt().coerceIn(0, points.lastIndex)
                    }
                },
        ) {
            val plot = Plot(gutter + 8.dp.toPx(), 6.dp.toPx(), size.width - 4.dp.toPx(), size.height - 20.dp.toPx())
            val yOf = { v: Double -> (plot.bottom - ((v - scale.min) / (scale.max - scale.min)) * plot.height).toFloat() }
            val slot = if (points.isEmpty()) plot.width else plot.width / points.size
            val xOf = { i: Int -> plot.left + slot * i + slot / 2 }
            axes(scale, plot, yOf, xLabels(points, xOf), measurer, tickStyle)
            val gap = 2.dp.toPx()
            val barW = min(24.dp.toPx(), max(1f, slot - gap))
            val r = min(4.dp.toPx(), barW / 2)
            val zero = yOf(0.0)
            points.forEachIndexed { i, p ->
                if (p.value == 0.0) return@forEachIndexed
                val x = xOf(i) - barW / 2
                val y = yOf(p.value)
                val top = min(y, zero); val bottom = max(y, zero)
                val rect = androidx.compose.ui.geometry.Rect(x, top, x + barW, bottom)
                val c = CornerRadius(r, r)
                val rr = if (p.value > 0) RoundRect(rect, c, c, CornerRadius.Zero, CornerRadius.Zero) else RoundRect(rect, CornerRadius.Zero, CornerRadius.Zero, c, c)
                val path = Path().apply { addRoundRect(rr) }
                drawPath(path, if (selected == -1 || selected == i) color else color.copy(alpha = 0.45f))
            }
        }
    }
}

/** Horizontal bars for ranking (e.g. top videos). The value sits at the bar's tip. */
@Composable
fun BarList(
    items: List<ChartPoint>,
    format: (Double) -> String,
    modifier: Modifier = Modifier,
    color: Color = ChartColors.Series1,
    onClick: ((Int) -> Unit)? = null,
) {
    val maxV = items.maxOfOrNull { it.value }?.takeIf { it > 0 } ?: 1.0
    Column(modifier, verticalArrangement = Arrangement.spacedBy(10.dp)) {
        items.forEachIndexed { i, p ->
            Column(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(8.dp))
                    .then(if (onClick != null) Modifier.clickable { onClick(i) } else Modifier)
                    .padding(vertical = 2.dp)
                    .semantics { contentDescription = "${p.label}: ${format(p.value)}" },
            ) {
                Text(p.label, style = MaterialTheme.typography.bodySmall, color = SpaceColors.Text, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Spacer(Modifier.height(3.dp))
                BoxWithConstraints(Modifier.fillMaxWidth()) {
                    val valueWidth = 64.dp
                    val barMax = maxWidth - valueWidth
                    val w = barMax * (p.value / maxV).toFloat().coerceIn(0f, 1f)
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(
                            Modifier.width(max(w.value, 2f).dp).height(14.dp)
                                .clip(RoundedCornerShape(topEnd = 4.dp, bottomEnd = 4.dp))
                                .background(color),
                        )
                        Spacer(Modifier.width(6.dp))
                        Text(format(p.value), style = MaterialTheme.typography.labelMedium.copy(fontWeight = FontWeight.Medium), color = SpaceColors.Text, maxLines = 1)
                    }
                }
            }
        }
    }
}

/** A small stat tile: label, value and an optional signed change. */
@Composable
fun StatTile(label: String, value: String, modifier: Modifier = Modifier, note: String? = null, delta: String? = null, deltaGood: Boolean? = null) {
    SpaceCard(modifier, padding = 14.dp) {
        Text(label, style = MaterialTheme.typography.bodySmall, color = SpaceColors.TextMuted, maxLines = 1, overflow = TextOverflow.Ellipsis)
        Spacer(Modifier.height(4.dp))
        Text(value, style = MaterialTheme.typography.headlineSmall, color = SpaceColors.Text, maxLines = 1)
        if (delta != null) {
            val c = when (deltaGood) { true -> SpaceColors.Success; false -> SpaceColors.Error; null -> SpaceColors.TextMuted }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(6.dp).clip(RoundedCornerShape(50)).background(c))
                Spacer(Modifier.width(4.dp))
                Text(delta, style = MaterialTheme.typography.bodySmall, color = SpaceColors.TextMuted, maxLines = 1)
            }
        }
        if (note != null) Muted(note, maxLines = 2)
    }
}
