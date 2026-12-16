package com.spacetoscale.creatorteam.ui.theme

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import kotlin.math.PI
import kotlin.math.sin
import kotlin.random.Random

private class Star(val x: Float, val y: Float, val r: Float, val phase: Float, val speed: Float, val tint: Color)

/**
 * The animated galaxy behind every screen: a deep navy gradient, two soft
 * nebula glows and slowly twinkling, drifting stars.
 */
@Composable
fun SpaceBackground(modifier: Modifier = Modifier, animate: Boolean = true, content: @Composable () -> Unit) {
    val stars = remember {
        val rnd = Random(42)
        List(140) {
            val tintRoll = rnd.nextFloat()
            Star(
                x = rnd.nextFloat(),
                y = rnd.nextFloat(),
                r = 0.6f + rnd.nextFloat() * 1.6f,
                phase = rnd.nextFloat() * 2f * PI.toFloat(),
                speed = 0.5f + rnd.nextFloat() * 1.5f,
                tint = when {
                    tintRoll < 0.12f -> SpaceColors.Cyan
                    tintRoll < 0.2f -> SpaceColors.Purple
                    else -> Color.White
                },
            )
        }
    }
    val t = if (animate) {
        val transition = rememberInfiniteTransition(label = "stars")
        val v by transition.animateFloat(
            initialValue = 0f,
            targetValue = 1f,
            animationSpec = infiniteRepeatable(tween(60_000, easing = LinearEasing), RepeatMode.Restart),
            label = "t",
        )
        v
    } else 0f

    Box(
        modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(SpaceColors.Navy, SpaceColors.Black, SpaceColors.Black))),
    ) {
        Canvas(Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height
            drawCircle(
                Brush.radialGradient(
                    listOf(SpaceColors.Purple.copy(alpha = 0.22f), Color.Transparent),
                    center = Offset(w * 0.85f, h * 0.12f),
                    radius = w * 0.75f,
                ),
                radius = w * 0.75f,
                center = Offset(w * 0.85f, h * 0.12f),
            )
            drawCircle(
                Brush.radialGradient(
                    listOf(SpaceColors.Blue.copy(alpha = 0.16f), Color.Transparent),
                    center = Offset(w * 0.1f, h * 0.7f),
                    radius = w * 0.8f,
                ),
                radius = w * 0.8f,
                center = Offset(w * 0.1f, h * 0.7f),
            )
            val angle = t * 2f * PI.toFloat()
            for (s in stars) {
                val twinkle = 0.45f + 0.55f * ((sin(angle * 20f * s.speed + s.phase) + 1f) / 2f)
                val y = ((s.y + t * 0.05f * s.speed) % 1f) * h
                drawCircle(s.tint.copy(alpha = twinkle * 0.85f), radius = s.r * density / 2f, center = Offset(s.x * w, y))
            }
        }
        content()
    }
}
