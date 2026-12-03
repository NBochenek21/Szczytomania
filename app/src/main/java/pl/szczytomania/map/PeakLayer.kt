package pl.szczytomania.map

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import androidx.core.graphics.createBitmap
import org.maplibre.android.camera.CameraUpdateFactory
import org.maplibre.android.geometry.LatLng
import org.maplibre.android.maps.MapLibreMap
import org.maplibre.android.maps.Style
import org.maplibre.android.style.expressions.Expression.accumulated
import org.maplibre.android.style.expressions.Expression.eq
import org.maplibre.android.style.expressions.Expression.get
import org.maplibre.android.style.expressions.Expression.has
import org.maplibre.android.style.expressions.Expression.literal
import org.maplibre.android.style.expressions.Expression.not
import org.maplibre.android.style.expressions.Expression.step
import org.maplibre.android.style.expressions.Expression.sum
import org.maplibre.android.style.expressions.Expression.switchCase
import org.maplibre.android.style.expressions.Expression.stop
import org.maplibre.android.style.expressions.Expression.zoom
import org.maplibre.android.style.layers.Property
import org.maplibre.android.style.layers.PropertyFactory.iconAllowOverlap
import org.maplibre.android.style.layers.PropertyFactory.iconIgnorePlacement
import org.maplibre.android.style.layers.PropertyFactory.iconImage
import org.maplibre.android.style.layers.PropertyFactory.iconSize
import org.maplibre.android.style.layers.PropertyFactory.symbolSortKey
import org.maplibre.android.style.layers.PropertyFactory.textAllowOverlap
import org.maplibre.android.style.layers.PropertyFactory.textAnchor
import org.maplibre.android.style.layers.PropertyFactory.textColor
import org.maplibre.android.style.layers.PropertyFactory.textField
import org.maplibre.android.style.layers.PropertyFactory.textFont
import org.maplibre.android.style.layers.PropertyFactory.textHaloColor
import org.maplibre.android.style.layers.PropertyFactory.textHaloWidth
import org.maplibre.android.style.layers.PropertyFactory.textIgnorePlacement
import org.maplibre.android.style.layers.PropertyFactory.textOffset
import org.maplibre.android.style.layers.PropertyFactory.textOptional
import org.maplibre.android.style.layers.PropertyFactory.textSize
import org.maplibre.android.style.layers.SymbolLayer
import org.maplibre.android.style.sources.GeoJsonOptions
import org.maplibre.android.style.sources.GeoJsonSource
import org.maplibre.geojson.Feature
import org.maplibre.geojson.FeatureCollection
import org.maplibre.geojson.Point
import pl.szczytomania.data.model.Peak
import pl.szczytomania.location.distanceMeters
import kotlin.math.roundToInt

/**
 * Warstwa szczytów na mapie: trójkąt (szary – do zdobycia, zielony – zdobyty) i nazwa pod nim.
 * Przy oddalonej mapie szczyty leżące blisko siebie łączą się w większy trójkąt z ich liczbą (grupa) –
 * stuknięcie w grupę przybliża mapę, aż szczyty się rozdzielą.
 */
object PeakLayer {

    private const val SOURCE_ID = "peaks"
    private const val LAYER_ID = "peaks"
    private const val CLUSTER_LAYER_ID = "peak-clusters"
    private const val ICON_ID = "peak"
    private const val ICON_CONQUERED_ID = "peak-conquered"
    private const val CLUSTER_ICON_ID = "peak-cluster"
    private const val CLUSTER_ICON_CONQUERED_ID = "peak-cluster-conquered"

    private const val PROPERTY_ID = "id"
    private const val PROPERTY_NAME = "name"
    private const val PROPERTY_CONQUERED = "conquered"

    // Właściwości grupy: liczbę szczytów (point_count) dodaje MapLibre, liczbę zdobytych liczymy sami.
    private const val PROPERTY_POINT_COUNT = "point_count"
    private const val PROPERTY_CONQUERED_COUNT = "conqueredCount"

    // Grupujemy do tego przybliżenia włącznie; od PEAK_MIN_ZOOM (9) w MapScreen każdy szczyt jest osobno.
    private const val CLUSTER_MAX_ZOOM = 8

    // Szczyty bliżej siebie niż tyle dp (na ekranie) trafiają do jednej grupy.
    private const val CLUSTER_RADIUS_DP = 40

    // Poniżej tego przybliżenia (widok całej Polski) pokazujemy same trójkąty, bez nazw.
    private const val NAMES_MIN_ZOOM = 7f

    // Trójkąt ma 20 dp – pole stuknięcia jest większe, żeby łatwo było trafić palcem.
    private const val TAP_RADIUS_DP = 24

    // Czcionka musi istnieć na serwerze stylu – "Noto Sans Regular" mają OpenFreeMap i MapTiler.
    private val FONT = arrayOf("Noto Sans Regular")

    /** Dodaje pustą warstwę do świeżo wczytanego stylu. Szczyty ustawia [setPeaks]. */
    fun addTo(style: Style, context: Context) {
        val density = context.resources.displayMetrics.density
        style.addImage(ICON_ID, peakIcon(density, PEAK_COLOR))
        style.addImage(ICON_CONQUERED_ID, peakIcon(density, CONQUERED_COLOR))
        style.addImage(CLUSTER_ICON_ID, peakIcon(density, PEAK_COLOR, CLUSTER_ICON_DP))
        style.addImage(CLUSTER_ICON_CONQUERED_ID, peakIcon(density, CONQUERED_COLOR, CLUSTER_ICON_DP))
        style.addSource(
            GeoJsonSource(
                SOURCE_ID,
                GeoJsonOptions()
                    .withCluster(true)
                    .withClusterMaxZoom(CLUSTER_MAX_ZOOM)
                    .withClusterRadius(CLUSTER_RADIUS_DP)
                    .withClusterProperty(
                        PROPERTY_CONQUERED_COUNT,
                        sum(accumulated(), get(PROPERTY_CONQUERED_COUNT)),
                        switchCase(get(PROPERTY_CONQUERED), literal(1), literal(0)),
                    ),
            ),
        )
        val isCluster = has(PROPERTY_POINT_COUNT)
        // Grupa: duży trójkąt z liczbą szczytów – zielony, gdy wszystkie w grupie są zdobyte, inaczej szary.
        style.addLayer(
            SymbolLayer(CLUSTER_LAYER_ID, SOURCE_ID).withFilter(isCluster).withProperties(
                iconImage(
                    switchCase(
                        eq(get(PROPERTY_CONQUERED_COUNT), get(PROPERTY_POINT_COUNT)), literal(CLUSTER_ICON_CONQUERED_ID),
                        literal(CLUSTER_ICON_ID),
                    ),
                ),
                // Większa grupa – większy trójkąt.
                iconSize(step(get(PROPERTY_POINT_COUNT), literal(0.85f), stop(10, literal(1f)), stop(30, literal(1.2f)))),
                iconAllowOverlap(true),
                iconIgnorePlacement(true),
                textField(get("point_count_abbreviated")),
                textFont(FONT),
                textSize(13f),
                // Liczba niżej środka – tam trójkąt jest najszerszy.
                textOffset(arrayOf(0f, 0.35f)),
                textColor("#FFFFFF"),
                textAllowOverlap(true),
                textIgnorePlacement(true),
            ),
        )
        style.addLayer(
            SymbolLayer(LAYER_ID, SOURCE_ID).withFilter(not(isCluster)).withProperties(
                iconImage(switchCase(get(PROPERTY_CONQUERED), literal(ICON_CONQUERED_ID), literal(ICON_ID))),
                // Zdobyte rysujemy na wierzchu – przy gęstych pasmach widać, co już zaliczone.
                symbolSortKey(switchCase(get(PROPERTY_CONQUERED), literal(1f), literal(0f))),
                iconAllowOverlap(true),
                iconIgnorePlacement(true),
                textField(step(zoom(), literal(""), stop(NAMES_MIN_ZOOM, get(PROPERTY_NAME)))),
                textFont(FONT),
                textSize(12f),
                textAnchor(Property.TEXT_ANCHOR_TOP),
                textOffset(arrayOf(0f, 0.9f)),
                // Gdy nazwy na siebie nachodzą, chowamy nazwę, ale trójkąt zostaje.
                textOptional(true),
                textColor("#1F2937"),
                textHaloColor("#FFFFFF"),
                textHaloWidth(1.5f),
            ),
        )
    }

    fun setPeaks(style: Style, peaks: List<Peak>, conqueredIds: Set<String> = emptySet()) {
        val features = peaks.map { peak ->
            Feature.fromGeometry(Point.fromLngLat(peak.lon, peak.lat)).apply {
                addStringProperty(PROPERTY_ID, peak.id)
                addStringProperty(PROPERTY_NAME, peak.name)
                addBooleanProperty(PROPERTY_CONQUERED, peak.id in conqueredIds)
            }
        }
        style.getSourceAs<GeoJsonSource>(SOURCE_ID)?.setGeoJson(FeatureCollection.fromFeatures(features))
    }

    /** Identyfikator szczytu najbliższego stuknięciu w [point] albo null, gdy stuknięto obok. */
    fun peakIdAt(map: MapLibreMap, point: LatLng, density: Float): String? {
        val tap = map.projection.toScreenLocation(point)
        val slop = TAP_RADIUS_DP * density
        return map.queryRenderedFeatures(RectF(tap.x - slop, tap.y - slop, tap.x + slop, tap.y + slop), LAYER_ID)
            .minByOrNull { feature ->
                val peak = feature.geometry() as Point
                distanceMeters(point.latitude, point.longitude, peak.latitude(), peak.longitude())
            }
            ?.getStringProperty(PROPERTY_ID)
    }

    /**
     * Jeśli stuknięto w grupę szczytów, przybliża mapę tak, żeby grupa się rozpadła, i zwraca true.
     * Gdy stuknięto obok grupy, nic nie robi i zwraca false.
     */
    fun zoomIntoClusterAt(map: MapLibreMap, point: LatLng, density: Float): Boolean {
        val tap = map.projection.toScreenLocation(point)
        val slop = TAP_RADIUS_DP * density
        val cluster = map.queryRenderedFeatures(RectF(tap.x - slop, tap.y - slop, tap.x + slop, tap.y + slop), CLUSTER_LAYER_ID)
            .firstOrNull() ?: return false
        val source = map.style?.getSourceAs<GeoJsonSource>(SOURCE_ID) ?: return false
        val center = cluster.geometry() as Point
        val zoom = source.getClusterExpansionZoom(cluster).toDouble()
        map.animateCamera(CameraUpdateFactory.newLatLngZoom(LatLng(center.latitude(), center.longitude()), maxOf(zoom, map.cameraPosition.zoom + 1)))
        return true
    }

    private fun peakIcon(density: Float, fill: Int, sizeDp: Int = 20): Bitmap {
        val size = (sizeDp * density).roundToInt()
        val stroke = (if (sizeDp > 20) 2f else 1.5f) * density
        val triangle = Path().apply {
            moveTo(size / 2f, stroke)
            lineTo(size - stroke, size - stroke)
            lineTo(stroke, size - stroke)
            close()
        }
        return createBitmap(size, size).also { bitmap ->
            val canvas = Canvas(bitmap)
            canvas.drawPath(triangle, Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = fill
                style = Paint.Style.FILL
            })
            canvas.drawPath(triangle, Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = OUTLINE_COLOR
                style = Paint.Style.STROKE
                strokeWidth = stroke
                strokeJoin = Paint.Join.ROUND
            })
        }
    }

    // Szary = szczyt do zdobycia (legenda z mockupu mapy).
    private const val PEAK_COLOR = 0xFF6B7280.toInt()

    // Zielony = zdobyty (ten sam co "zdobyte" w aplikacji).
    private const val CONQUERED_COLOR = 0xFF2F5D3A.toInt()
    private const val OUTLINE_COLOR = 0xFFFFFFFF.toInt()

    // Trójkąt grupy jest większy niż pojedynczego szczytu (20 dp), żeby zmieściła się w nim liczba.
    private const val CLUSTER_ICON_DP = 38
}
