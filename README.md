# Grove IR-Temperatursensor (MLX90615) für Calliope mini V3

MakeCode-Erweiterung für den
[Grove – Digital Infrared Temperature Sensor](https://wiki.seeedstudio.com/Grove-Digital_Infrared_Temperature_Sensor/)
von Seeed Studio. Der Sensor misst berührungslos die Temperatur eines Objekts
(−40 bis 115 °C) und die Umgebungstemperatur (−40 bis 85 °C).

## Anschluss

Standard ist die linke Grove-Buchse **A0 (I2C)**: SDA = C20, SCL = C19.
Dann ist kein zusätzlicher Block nötig.

Mit dem Block `IR-Temperatursensor an SDA … SCL …` kannst du andere Pins wählen,
z.B. die Grove-Buchse **A1** (C16/C17). Für alle Pins außer C20/C19 verwendet die
Erweiterung Software-I2C. Kommen keine Werte, SDA und SCL vertauschen.

## Blöcke

* `IR-Temperatursensor an SDA … SCL …` – Pins wählen (Block in „beim Start“ setzen)
* `Objekttemperatur in °C/°F` – Temperatur des angepeilten Objekts
* `Umgebungstemperatur in °C/°F` – Temperatur des Sensors selbst
* `IR-Temperatursensor verbunden` – wahr, wenn der Sensor antwortet
* *(mehr…)* `I2C-Adresse` – nur nötig bei umprogrammierter Adresse (Standard 0x5B = 91)

Antwortet der Sensor nicht, liefern die Messblöcke **−999**.

Tipp: Für genaue Werte das Objekt in etwa 1–3 cm Abstand halten. Der Sensor hat
einen Messwinkel von ca. 100°, aus größerer Entfernung misst er einen
Mittelwert über eine große Fläche.

## Beispiel

```blocks
input.onButtonPressed(Button.A, function () {
    basic.showNumber(groveIRTemperatur.objekttemperatur(IRTempEinheit.Celsius))
})
```

## Unterstützte Ziele

* Calliope mini (V3)
* micro:bit

## Lizenz

MIT
