class InputHandler {
    constructor() {
        this.keys = {};
        this.justPressed = {};

        window.addEventListener('keydown', (e) => {
            if (['Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'KeyR', 'KeyV', 'KeyF', 'KeyH', 'KeyQ'].includes(e.code)) {
                e.preventDefault();
            }
            if (!this.keys[e.code]) {
                this.justPressed[e.code] = true;
            }
            this.keys[e.code] = true;
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
    }

    isHeld(code) {
        return !!this.keys[code];
    }

    wasPressed(code) {
        const val = !!this.justPressed[code];
        this.justPressed[code] = false;
        return val;
    }

    clearJustPressed() {
        this.justPressed = {};
    }

    // Touch support — simulate keyboard input from touch buttons
    simulateKeyDown(code) {
        if (!this.keys[code]) {
            this.justPressed[code] = true;
        }
        this.keys[code] = true;
    }

    simulateKeyUp(code) {
        this.keys[code] = false;
    }

    static isMobile() {
        return ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    }
}
