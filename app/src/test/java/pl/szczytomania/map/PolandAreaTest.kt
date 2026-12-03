package pl.szczytomania.map

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.double
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import pl.szczytomania.map.offline.MapRegions
import java.io.File

class PolandAreaTest {

    @Test
    fun mapCanReachEveryPeakAndRegion() {
        // Szczyty przy granicach: Rysy, Tarnica, Śnieżka, a także Hel i Suwałki.
        assertTrue(PolandArea.contains(49.179, 20.088))
        assertTrue(PolandArea.contains(49.075, 22.726))
        assertTrue(PolandArea.contains(50.736, 15.740))
        assertTrue(PolandArea.contains(54.60, 18.80))
        assertTrue(PolandArea.contains(54.10, 22.93))
        MapRegions.all.forEach { region ->
            assertTrue(region.name, PolandArea.contains(region.south, region.west) && PolandArea.contains(region.north, region.east))
        }
    }

    @Test
    fun mapDoesNotGoAbroad() {
        assertFalse(PolandArea.contains(52.52, 13.40)) // Berlin
        assertFalse(PolandArea.contains(48.21, 16.37)) // Wiedeń
        assertFalse(PolandArea.contains(50.45, 30.52)) // Kijów
        assertFalse(PolandArea.contains(40.71, -74.0)) // Nowy Jork
    }

    @Test
    fun allPeaksFromFileAreInside() {
        val peaks = Json.parseToJsonElement(File("src/main/assets/peaks/peaks.json").readText()).jsonObject["peaks"]!!.jsonArray
        assertTrue(peaks.isNotEmpty())
        peaks.forEach { element ->
            val peak = element.jsonObject
            val lat = peak["lat"]!!.jsonPrimitive.double
            val lon = peak["lon"]!!.jsonPrimitive.double
            assertTrue(peak["name"].toString(), PolandArea.contains(lat, lon))
        }
    }
}
