
extension MobileFoldUITests {
    func testCaptureForSite() {
        for theme in ["light", "dark"] {
            app.launchEnvironment["MEDIFLOW_APPLE_DEMO"] = "1"
            app.launchArguments = [
                "-AppleLanguages", "(it)",
                "-AppleLocale", "it_IT",
                "-mediflow.apple.appearance.theme", theme
            ]
            fold(to: 0)
            app.launch()
            let row = app.buttons["patient-cell-demo-0"]
            let name = element("patient-detail-name")
            waitForUIReady(row, in: app)
            func picture(_ scene: String) {
                Thread.sleep(forTimeInterval: 0.9)
                attachScreen(scene + "-" + theme)
            }
            picture("chiuso-elenco")
            row.tap()
            XCTAssertTrue(name.waitForExistence(timeout: 10))
            XCTAssertFalse(row.isHittable)
            let first = name.label
            picture("chiuso-scheda")
            fold(to: .pi)
            waitForUIReady(row, in: app)
            XCTAssertTrue(row.isSelected)
            XCTAssertEqual(name.label, first)
            XCTAssertLessThanOrEqual(row.frame.maxX, name.frame.minX)
            picture("aperto-scheda")
            let therapies = app.buttons["patient-section-therapies"]
            reveal(therapies)
            therapies.tap()
            XCTAssertTrue(therapies.isSelected)
            picture("aperto-terapie")
            fold(to: 0)
            waitForUIReady(therapies, in: app)
            XCTAssertTrue(therapies.isSelected)
            XCTAssertFalse(row.isHittable)
            picture("chiuso-terapie")
            app.terminate()
        }
    }
}
