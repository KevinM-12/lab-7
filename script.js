
const URL_MODELO = "./my_model/";

let model;
let webcam;
let maxPredictions = 0;
let iniciando = false;
let ejecutando = false;
let animationId = null;

const webcamContainer =
    document.getElementById("webcam-container");

const labelContainer =
    document.getElementById("label-container");

const startButton =
    document.getElementById("start-button");

const stopButton =
    document.getElementById("stop-button");

const status =
    document.getElementById("status");

const statusText =
    document.getElementById("status-text");


// ACTUALIZAR ESTADO VISUAL
function actualizarEstado(texto, activo = false) {
    statusText.textContent = texto;
    status.classList.toggle("active", activo);
}


// INICIAR MODELO Y CÁMARA
async function iniciar() {

    if (iniciando || ejecutando) return;

    iniciando = true;
    startButton.disabled = true;

    actualizarEstado("Iniciando...");

    try {

        // Cargar modelo
        if (!model) {

            const modelURL =
                URL_MODELO + "model.json";

            const metadataURL =
                URL_MODELO + "metadata.json";

            model = await tmImage.load(
                modelURL,
                metadataURL
            );

            maxPredictions = model.getTotalClasses();
        }

        // Configurar cámara
        webcam = new tmImage.Webcam(250, 250, true);

        await webcam.setup();
        await webcam.play();

        // Mostrar cámara
        webcamContainer.innerHTML = "";
        webcamContainer.appendChild(webcam.canvas);

        // Preparar resultados
        labelContainer.innerHTML = "";

        for (let i = 0; i < maxPredictions; i++) {

            const prediction =
                document.createElement("div");

            prediction.className = "prediction";

            const info =
                document.createElement("div");

            info.className = "prediction-info";

            const name =
                document.createElement("span");

            name.className = "prediction-name";

            const value =
                document.createElement("span");

            value.className = "prediction-value";

            info.appendChild(name);
            info.appendChild(value);

            const progress =
                document.createElement("div");

            progress.className = "progress";

            const bar =
                document.createElement("div");

            bar.className = "progress-bar";

            progress.appendChild(bar);

            prediction.appendChild(info);
            prediction.appendChild(progress);

            labelContainer.appendChild(prediction);
        }

        // Activar detector
        ejecutando = true;

        startButton.disabled = true;
        stopButton.disabled = false;

        actualizarEstado("Cámara activa", true);

        loop();

    } catch (error) {

        console.error("Error al iniciar:", error);

        detener();

        actualizarEstado("Error al iniciar");

        alert(
            "No se pudo iniciar la cámara o cargar el modelo. " +
            "Revisa la carpeta my_model, los permisos de cámara " +
            "y la consola del navegador."
        );

    } finally {

        iniciando = false;

        if (!ejecutando) {
            startButton.disabled = false;
        }
    }
}


// BUCLE DE DETECCIÓN
async function loop() {

    if (!ejecutando) return;

    try {

        webcam.update();

        await predecir();

    } catch (error) {

        console.error("Error durante la detección:", error);

        detener();

        actualizarEstado("Error de detección");

        return;
    }

    if (ejecutando) {
        animationId =
            window.requestAnimationFrame(loop);
    }
}


// REALIZAR PREDICCIONES
async function predecir() {

    const predicciones =
        await model.predict(webcam.canvas);

    if (!ejecutando) return;

    for (let i = 0; i < maxPredictions; i++) {

        const porcentaje =
            predicciones[i].probability * 100;

        const elemento =
            labelContainer.children[i];

        elemento.querySelector(
            ".prediction-name"
        ).textContent = predicciones[i].className;

        elemento.querySelector(
            ".prediction-value"
        ).textContent = porcentaje.toFixed(1) + "%";

        elemento.querySelector(
            ".progress-bar"
        ).style.width = porcentaje + "%";
    }
}


// DETENER CÁMARA
function detener() {

    ejecutando = false;

    if (animationId !== null) {
        window.cancelAnimationFrame(animationId);
        animationId = null;
    }

    if (webcam) {
        webcam.stop();
        webcam = null;
    }

    webcamContainer.innerHTML = `
        <div class="camera-placeholder">
            <div class="camera-icon">📷</div>
            <p>
                La cámara está detenida.<br>
                Puedes iniciar nuevamente.
            </p>
        </div>
    `;

    startButton.disabled = iniciando;
    stopButton.disabled = true;

    actualizarEstado("Desconectado");
}
