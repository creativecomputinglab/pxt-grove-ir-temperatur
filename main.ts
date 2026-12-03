/**
 * MakeCode-Erweiterung für den Grove Digital Infrared Temperature Sensor
 * (Seeed Studio, Chip: Melexis MLX90615) – für Calliope mini V3 (und micro:bit).
 *
 * Standard: Grove-Buchse A0 (Hardware-I2C, SDA = C20, SCL = C19).
 * Hinweis: Der Platinen-Pin C20 heißt im MakeCode-Kern "DigitalPin.C18" (intern P20).
 * Andere Pins (z.B. Grove A1 mit C16/C17) werden per Software-I2C angesteuert.
 */

enum IRTempEinheit {
    //% block="°C"
    Celsius = 0,
    //% block="°F"
    Fahrenheit = 1
}

/**
 * Pins mit den Namen, wie sie auf dem Calliope mini V3 aufgedruckt sind.
 * Die Zahlen sind die internen Pin-IDs aus dem MakeCode-Kern (DigitalPin).
 */
enum IRTempPin {
    //% block="C20 (SDA, A0)"
    C20 = 25,
    //% block="C19 (SCL, A0)"
    C19 = 24,
    //% block="C16 (A1)"
    C16 = 9,
    //% block="C17 (A1)"
    C17 = 15,
    //% block="P0"
    P0 = 19,
    //% block="P1"
    P1 = 7,
    //% block="P2"
    P2 = 8,
    //% block="P3"
    P3 = 23,
    //% block="C4"
    C4 = 10,
    //% block="C5"
    C5 = 11,
    //% block="C6"
    C6 = 17,
    //% block="C7"
    C7 = 20,
    //% block="C8"
    C8 = 21,
    //% block="C9"
    C9 = 22,
    //% block="C10"
    C10 = 16,
    //% block="C11"
    C11 = 14,
    //% block="C12"
    C12 = 13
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

    // Pins: Standard ist der Hardware-I2C-Bus (Grove A0: SDA = C20, im Kern DigitalPin.C18)
    let pinSDA = DigitalPin.C18
    let pinSCL = DigitalPin.C19
    let softwareI2C = false

    /**
     * Legt fest, an welchen Pins der Sensor angeschlossen ist.
     * Grove A0 (I2C): SDA C20, SCL C19 – das ist der Standard, der Block ist dann nicht nötig.
     * Bei anderen Pins (z.B. Grove A1: C16/C17) wird Software-I2C verwendet.
     * Kommen keine Werte, SDA und SCL vertauschen.
     * @param sda Datenleitung (Grove: weißes Kabel), z.B. IRTempPin.C20
     * @param scl Taktleitung (Grove: gelbes Kabel), z.B. IRTempPin.C19
     */
    //% blockId=groveirtemp_pins
    //% block="IR-Temperatursensor an SDA %sda SCL %scl"
    //% sda.defl=IRTempPin.C20 scl.defl=IRTempPin.C19
    //% sda.fieldEditor="gridpicker" sda.fieldOptions.columns=4
    //% scl.fieldEditor="gridpicker" scl.fieldOptions.columns=4
    //% weight=110
    export function setzePins(sda: IRTempPin, scl: IRTempPin): void {
        pinSDA = <DigitalPin><number>sda
        pinSCL = <DigitalPin><number>scl
        softwareI2C = !(sda == IRTempPin.C20 && scl == IRTempPin.C19)
        if (softwareI2C) {
            pins.setPull(pinSDA, PinPullMode.PullUp)
            pins.setPull(pinSCL, PinPullMode.PullUp)
            loslassen(pinSDA)
            loslassen(pinSCL)
        }
    }

    // ---------- Software-I2C (Open-Drain-Nachbildung) ----------

    // Leitung freigeben: Pin als Eingang -> Pull-up zieht auf HIGH
    function loslassen(pin: DigitalPin): number {
        return pins.digitalReadPin(pin)
    }

    // Leitung aktiv auf LOW ziehen
    function ziehen(pin: DigitalPin): void {
        pins.digitalWritePin(pin, 0)
    }

    // SCL freigeben und warten, falls der Sensor den Takt festhält (Clock Stretching)
    function sclHoch(): void {
        let n = 0
        while (loslassen(pinSCL) == 0 && n < 100) {
            control.waitMicros(10)
            n++
        }
    }

    function swStart(): void {
        loslassen(pinSDA)
        sclHoch()
        ziehen(pinSDA)
        ziehen(pinSCL)
    }

    function swStop(): void {
        ziehen(pinSDA)
        sclHoch()
        loslassen(pinSDA)
    }

    // Sendet ein Byte, gibt true zurück, wenn der Sensor quittiert (ACK)
    function swSchreibeByte(wert: number): boolean {
        for (let i = 7; i >= 0; i--) {
            if ((wert >> i) & 1) loslassen(pinSDA)
            else ziehen(pinSDA)
            sclHoch()
            ziehen(pinSCL)
        }
        loslassen(pinSDA)
        sclHoch()
        const ack = loslassen(pinSDA) == 0
        ziehen(pinSCL)
        return ack
    }

    function swLeseByte(bestaetigen: boolean): number {
        let wert = 0
        loslassen(pinSDA)
        for (let i = 0; i < 8; i++) {
            sclHoch()
            wert = (wert << 1) | loslassen(pinSDA)
            ziehen(pinSCL)
        }
        if (bestaetigen) ziehen(pinSDA)
        else loslassen(pinSDA)
        sclHoch()
        ziehen(pinSCL)
        loslassen(pinSDA)
        return wert
    }

    // SMBus "Read Word" per Software-I2C: liefert [LSB, MSB, PEC] oder null
    function swLeseWort(register: number): number[] {
        swStart()
        let ok = swSchreibeByte(adresse << 1)
        ok = ok && swSchreibeByte(register)
        if (!ok) {
            swStop()
            return null
        }
        swStart() // Repeated Start
        if (!swSchreibeByte((adresse << 1) | 1)) {
            swStop()
            return null
        }
        const lsb = swLeseByte(true)
        const msb = swLeseByte(true)
        const pec = swLeseByte(false)
        swStop()
        return [lsb, msb, pec]
    }

    // ---------- Gemeinsame Logik ----------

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
            let lsb = 0
            let msb = 0
            let pec = 0
            let gelesen = false
            if (softwareI2C) {
                const daten = swLeseWort(register)
                if (daten) {
                    lsb = daten[0]
                    msb = daten[1]
                    pec = daten[2]
                    gelesen = true
                }
            } else {
                // Befehl senden, ohne STOP (Repeated Start)
                pins.i2cWriteNumber(adresse, register, NumberFormat.UInt8LE, true)
                const antwort = pins.i2cReadBuffer(adresse, 3, false)
                lsb = antwort[0]
                msb = antwort[1]
                pec = antwort[2]
                gelesen = true
            }
            if (gelesen) {
                const erwartet = crc8([adresse << 1, register, (adresse << 1) | 1, lsb, msb])
                // Bit 15 ist beim MLX90615 ein Fehler-Flag
                if (pec == erwartet && (msb & 0x80) == 0) {
                    return (msb << 8) | lsb
                }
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
     * Prüft, ob der Sensor antwortet.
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
