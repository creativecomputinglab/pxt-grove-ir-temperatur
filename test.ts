// Testprogramm: zeigt bei Knopf A die Objekttemperatur, bei Knopf B die Umgebungstemperatur
if (!groveIRTemperatur.istVerbunden()) {
    basic.showIcon(IconNames.No)
}
input.onButtonPressed(Button.A, function () {
    basic.showNumber(groveIRTemperatur.objekttemperatur(IRTempEinheit.Celsius))
})
input.onButtonPressed(Button.B, function () {
    basic.showNumber(groveIRTemperatur.umgebungstemperatur(IRTempEinheit.Celsius))
})
basic.forever(function () {
    serial.writeValue("Objekt", groveIRTemperatur.objekttemperatur(IRTempEinheit.Celsius))
    serial.writeValue("Umgebung", groveIRTemperatur.umgebungstemperatur(IRTempEinheit.Celsius))
    basic.pause(1000)
})
