/**
 * MakeCode-Erweiterung für den Grove Digital Infrared Temperature Sensor
 * (Seeed Studio, Chip: Melexis MLX90615) – für Calliope mini V3 (und micro:bit).
 *
 * Anschluss: Grove-Buchse A0 (I2C) am Calliope mini.
 * Der Sensor kommuniziert per SMBus/I2C, Standardadresse 0x5B.
 */

enum IRTempEinheit {
    //% block="°C"
    Celsius = 0,
    //% block="°F"
    Fahrenheit = 1
}

//% color="#e6563a" weight=90 icon="" block="IR-Temperatur"
namespace groveIRTemperatur {
    // Werkseitige SMBus-Adresse des MLX90615
    let adresse = 0x5B

    // RAM-Zugriff: Befehl = 0x20 | RAM-Adresse
    const RAM_UMGEBUNG = 0x26  // Ta – Temperatur des Sensors selbst
    const RAM_OBJEKT = 0x27    // To – Temperatur des angepeilten Objekts

    /** Rückgabewert, wenn der Sensor nicht antwortet */
    export const FEHLERWERT = -999

    /**
     * CRC-8 (Polynom 0x07), wie im SMBus-Standard für die Prüfsumme (PEC).
     */
    function crc8(daten: number[]): number {
        let crc = 0
        for (let i = 0; i < daten.length; i++) {
            crc ^= daten[i] & 0xFF
            for (let bit = 0; bit < 8; bit++) {
                if (crc & 0x80) {
                    crc = ((crc << 1) ^ 0x07) & 0xFF
                } else {
                    crc = (crc << 1) & 0xFF
                }
            }
        }
        return crc
    }

    /**
     * Liest ein 16-Bit-Wort aus dem RAM des Sensors (SMBus "Read Word" mit PEC).
     * Gibt -1 zurück, wenn nach mehreren Versuchen keine gültige Antwort kam.
     */
    function leseRoh(register: number): number {
        for (let versuch = 0; versuch < 3; versuch++) {
            // Befehl senden, ohne STOP (Repeated Start)
            pins.i2cWriteNumber(adresse, register, NumberFormat.UInt8LE, true)
            const antwort = pins.i2cReadBuffer(adresse, 3, false)
            const lsb = antwort[0]
            const msb = antwort[1]
            const pec = antwort[2]
            const erwartet = crc8([adresse << 1, register, (adresse << 1) | 1, lsb, msb])
            // Bit 15 ist beim MLX90615 ein Fehler-Flag
            if (pec == erwartet && (msb & 0x80) == 0) {
                return (msb << 8) | lsb
            }
            basic.pause(5)
        }
        return -1
    }

    function inEinheit(roh: number, einheit: IRTempEinheit): number {
        if (roh < 0) return FEHLERWERT
        // Auflösung 0,02 K pro Bit, Nullpunkt bei 0 K
        let celsius = roh * 0.02 - 273.15
        let wert = einheit == IRTempEinheit.Fahrenheit ? celsius * 9 / 5 + 32 : celsius
        return Math.round(wert * 100) / 100
    }

    /**
     * Temperatur des Objekts, auf das der Sensor zeigt (berührungslos).
     * Tipp: Objekt in ca. 1–3 cm Abstand halten, Sensor nicht berühren.
     * Liefert -999, wenn der Sensor nicht antwortet.
     * @param einheit °C oder °F
     */
    //% blockId=groveirtemp_objekt
    //% block="Objekttemperatur in %einheit"
    //% weight=100
    export function objekttemperatur(einheit: IRTempEinheit = IRTempEinheit.Celsius): number {
        return inEinheit(leseRoh(RAM_OBJEKT), einheit)
    }

    /**
     * Umgebungstemperatur (Temperatur des Sensorgehäuses).
     * Liefert -999, wenn der Sensor nicht antwortet.
     * @param einheit °C oder °F
     */
    //% blockId=groveirtemp_umgebung
    //% block="Umgebungstemperatur in %einheit"
    //% weight=90
    export function umgebungstemperatur(einheit: IRTempEinheit = IRTempEinheit.Celsius): number {
        return inEinheit(leseRoh(RAM_UMGEBUNG), einheit)
    }

    /**
     * Prüft, ob der Sensor am I2C-Bus antwortet.
     */
    //% blockId=groveirtemp_verbunden
    //% block="IR-Temperatursensor verbunden"
    //% weight=80
    export function istVerbunden(): boolean {
        return leseRoh(RAM_UMGEBUNG) >= 0
    }

    /**
     * Ändert die I2C-Adresse, mit der die Erweiterung spricht
     * (nur nötig, wenn die Adresse des Sensors umprogrammiert wurde).
     * @param neueAdresse I2C-Adresse, z.B. 91 (= 0x5B)
     */
    //% blockId=groveirtemp_adresse
    //% block="IR-Temperatursensor: I2C-Adresse %neueAdresse"
    //% neueAdresse.defl=91 neueAdresse.min=1 neueAdresse.max=127
    //% advanced=true
    export function setzeAdresse(neueAdresse: number): void {
        adresse = neueAdresse & 0x7F
    }
}
