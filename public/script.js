/* ================================================= */
/* NEXACHAT - GÜNCEL SCRIPT                         */
/* ================================================= */

const $ = id => document.getElementById(id)

const profileImage = $("profileImage")
const profilePreview = $("profilePreview")
const usernameInput = $("username")
const favoriteGame = $("favoriteGame")
const confirmProfile = $("confirmProfile")

const profileScreen = $("profileScreen")
const mainScreen = $("mainScreen")
const roomScreen = $("roomScreen")

const displayUsername = $("displayUsername")
const displayGame = $("displayGame")
const userAvatar = $("userAvatar")

const localParticipantAvatar = $("localParticipantAvatar")
const roomUsername = $("roomUsername")

const createRoomButton = $("createRoom")
const joinRoomButton = $("joinRoom")

const joinModal = $("joinModal")
const closeJoinModal = $("closeJoinModal")
const joinRoomInput = $("joinRoomInput")
const joinRoomError = $("joinRoomError")
const confirmJoinRoom = $("confirmJoinRoom")

const roomCodeDisplay = $("roomCodeDisplay")
const copyRoomCode = $("copyRoomCode")

const leaveRoomButton = $("leaveRoom")
const roomLeaveButton = $("roomLeaveButton")

const micButton = $("micButton")
const screenButton = $("screenButton")
const speakerButton = $("speakerButton")

const participants = $("participants")
const remoteAudios = $("remoteAudios")

const localParticipant = $("localParticipant")
const localMicStatus = $("localMicStatus")

const accountSettingsButton = $("accountSettingsButton")
const mainAccountSettings = $("mainAccountSettings")

const accountSettingsModal = $("accountSettingsModal")
const closeAccountSettings = $("closeAccountSettings")

const changeProfilePhoto = $("changeProfilePhoto")
const changeUsername = $("changeUsername")
const settingsFavoriteGame = $("settingsFavoriteGame")

const aboutButton = $("aboutButton")
const whyButton = $("whyButton")

const infoModal = $("infoModal")
const closeInfoModal = $("closeInfoModal")
const infoTitle = $("infoTitle")
const infoText = $("infoText")

const roomSettingsButton = $("roomSettingsButton")
const roomSettingsModal = $("roomSettingsModal")
const closeRoomSettings = $("closeRoomSettings")

const interfaceTheme = $("interfaceTheme")
const chatTheme = $("chatTheme")
const volumeControl = $("volumeControl")
const volumeValue = $("volumeValue")
const microphoneSettings = $("microphoneSettings")
const noiseSuppression = $("noiseSuppression")

const chatForm = $("chatForm")
const chatInput = $("chatInput")
const chatMessages = $("chatMessages")

let selectedImage = null
let username = ""
let favoriteGameValue = ""

let roomCode = ""
let clientId = crypto.randomUUID()

let localStream = null
let screenStream = null

let peerConnections = {}
let knownPeers = new Set()

let signalTimer = null
let peerTimer = null

let microphoneEnabled = true
let speakerEnabled = true

let audioContext = null
let localAnalyser = null
let localVolumeTimer = null


/* ================================================= */
/* PROFİL FOTOĞRAFI                                  */
/* ================================================= */

profileImage.addEventListener("change", function () {

    const file = this.files[0]

    if (!file) return

    if (!file.type.startsWith("image/")) {
        alert("Lütfen geçerli bir resim seç")
        return
    }

    const reader = new FileReader()

    reader.onload = event => {

        selectedImage = event.target.result

        profilePreview.innerHTML = `
            <img src="${selectedImage}">
        `
    }

    reader.readAsDataURL(file)
})


/* ================================================= */
/* PROFİLİ ONAYLA                                    */
/* ================================================= */

confirmProfile.addEventListener("click", function () {

    const name = usernameInput.value.trim()

    if (name.length < 3) {
        alert("Kullanıcı adın en az 3 karakter olmalı")
        usernameInput.focus()
        return
    }

    if (name.length > 16) {
        alert("Kullanıcı adın en fazla 16 karakter olabilir")
        usernameInput.focus()
        return
    }

    username = name
    favoriteGameValue = favoriteGame.value

    displayUsername.textContent = username
    roomUsername.textContent = username

    displayGame.textContent =
        favoriteGameValue
            ? favoriteGameValue
            : ""

    if (selectedImage) {

        userAvatar.innerHTML = `
            <img src="${selectedImage}">
        `

        localParticipantAvatar.innerHTML = `
            <img src="${selectedImage}">
        `
    }

    profileScreen.classList.add("hidden")
    mainScreen.classList.remove("hidden")
})


/* ENTER İLE PROFİL ONAYLAMA */

usernameInput.addEventListener("keydown", event => {

    if (event.key === "Enter") {
        confirmProfile.click()
    }

})


/* ================================================= */
/* ODA KODU                                         */
/* ================================================= */

function generateRoomCode() {

    const chars =
        "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

    let code = ""

    for (let i = 0; i < 6; i++) {

        code += chars[
            Math.floor(
                Math.random() * chars.length
            )
        ]
    }

    return code
}


/* ================================================= */
/* ODA OLUŞTUR                                      */
/* ================================================= */

createRoomButton.addEventListener("click", async () => {

    if (!username) {
        alert("Önce profilini oluştur")
        return
    }

    roomCode = generateRoomCode()

    try {

        const response = await fetch("/api/rooms", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                roomCode
            })

        })

        if (!response.ok) {
            throw new Error("Oda oluşturulamadı")
        }

        await enterRoom()

    } catch (error) {

        console.error(error)

        alert(
            "Oda oluşturulamadı\n\n" +
            "Server çalışıyor mu kontrol et"
        )
    }

})


/* ================================================= */
/* ODAYA KATIL MODAL                                 */
/* ================================================= */

joinRoomButton.addEventListener("click", () => {

    joinRoomInput.value = ""
    joinRoomError.textContent = ""

    joinModal.classList.remove("hidden")

    setTimeout(() => {
        joinRoomInput.focus()
    }, 100)

})


closeJoinModal.addEventListener("click", () => {

    joinModal.classList.add("hidden")

})


joinModal.addEventListener("click", event => {

    if (event.target === joinModal) {
        joinModal.classList.add("hidden")
    }

})


joinRoomInput.addEventListener("input", function () {

    this.value = this.value
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .substring(0, 6)

})


joinRoomInput.addEventListener("keydown", event => {

    if (event.key === "Enter") {
        confirmJoinRoom.click()
    }

    if (event.key === "Escape") {
        closeJoinModal.click()
    }

})


/* ================================================= */
/* ODAYA KATIL                                      */
/* ================================================= */

confirmJoinRoom.addEventListener("click", async () => {

    const code =
        joinRoomInput.value
            .trim()
            .toUpperCase()

    if (code.length !== 6) {

        joinRoomError.textContent =
            "Oda kodu 6 karakter olmalı"

        return
    }

    roomCode = code

    try {

        const response = await fetch(
            `/api/rooms/${encodeURIComponent(roomCode)}`
        )

        if (!response.ok) {

            joinRoomError.textContent =
                "Bu oda bulunamadı"

            return
        }

        joinModal.classList.add("hidden")

        await enterRoom()

    } catch (error) {

        console.error(error)

        joinRoomError.textContent =
            "Odaya bağlanırken hata oluştu"
    }

})


/* ================================================= */
/* ODAYA GİR                                        */
/* ================================================= */

async function enterRoom() {

    roomCodeDisplay.textContent = roomCode
    roomUsername.textContent = username

    if (selectedImage) {

        localParticipantAvatar.innerHTML = `
            <img src="${selectedImage}">
        `
    }

    try {

        localStream =
            await navigator.mediaDevices.getUserMedia({

                audio: {
                    echoCancellation: noiseSuppression
                        ? noiseSuppression.checked
                        : true,

                    noiseSuppression: noiseSuppression
                        ? noiseSuppression.checked
                        : true,

                    autoGainControl: true
                }

            })

    } catch (error) {

        console.error(error)

        alert(
            "Mikrofon izni alınamadı\n\n" +
            "Tarayıcıdan mikrofon iznine izin ver"
        )

        return
    }

    profileScreen.classList.add("hidden")
    mainScreen.classList.add("hidden")
    roomScreen.classList.remove("hidden")

    microphoneEnabled = true
    speakerEnabled = true

    updateMicButton()
    updateSpeakerButton()

    startVoiceDetection()

    await registerUser()

    startSignalPolling()
    startPeerPolling()

}


/* ================================================= */
/* SERVER KAYDI                                     */
/* ================================================= */

async function registerUser() {

    const response = await fetch(
        "/api/rooms/register",
        {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                roomCode,
                clientId,
                username

            })

        }
    )

    if (!response.ok) {
        throw new Error("Kullanıcı kaydedilemedi")
    }

}


/* ================================================= */
/* KULLANICILARI KONTROL                            */
/* ================================================= */

async function checkPeers() {

    if (!roomCode) return

    try {

        const response =
            await fetch(
                `/api/rooms/${encodeURIComponent(roomCode)}/users`
            )

        if (!response.ok) return

        const users = await response.json()

        const currentIds = new Set()

        users.forEach(user => {

            currentIds.add(user.clientId)

            if (user.clientId === clientId) return

            if (!knownPeers.has(user.clientId)) {

                knownPeers.add(user.clientId)

                addParticipant(user)

                if (clientId < user.clientId) {
                    createOffer(user.clientId)
                }
            }

        })


        for (const peerId of knownPeers) {

            if (!currentIds.has(peerId)) {

                removePeer(peerId)
                knownPeers.delete(peerId)

            }
        }

        updateParticipantCount()

    } catch (error) {

        console.error(
            "Kullanıcı kontrol hatası",
            error
        )

    }

}


/* ================================================= */
/* WEBRTC                                           */
/* ================================================= */

function createPeerConnection(peerId) {

    if (peerConnections[peerId]) {
        return peerConnections[peerId]
    }

    const connection =
        new RTCPeerConnection({

            iceServers: [

                {
                    urls:
                        "stun:stun.l.google.com:19302"
                },

                {
                    urls:
                        "stun:stun1.l.google.com:19302"
                }

            ]

        })


    if (localStream) {

        localStream
            .getTracks()
            .forEach(track => {

                connection.addTrack(
                    track,
                    localStream
                )

            })

    }


    connection.ontrack = event => {

        const stream = event.streams[0]

        let audio =
            document.getElementById(
                `audio-${peerId}`
            )

        if (!audio) {

            audio =
                document.createElement("audio")

            audio.id =
                `audio-${peerId}`

            audio.autoplay = true
            audio.playsInline = true

            remoteAudios.appendChild(audio)
        }

        audio.srcObject = stream
        audio.muted = !speakerEnabled

        audio.volume =
            Number(volumeControl.value) / 100

        startRemoteVoiceDetection(
            peerId,
            stream
        )

    }


    connection.onicecandidate = event => {

        if (!event.candidate) return

        sendSignal({

            type: "ice",

            from: clientId,

            to: peerId,

            candidate: event.candidate

        })

    }


    connection.onconnectionstatechange = () => {

        const state =
            connection.connectionState

        if (
            state === "failed" ||
            state === "closed" ||
            state === "disconnected"
        ) {

            removePeer(peerId)
        }

    }


    peerConnections[peerId] = connection

    return connection
}


/* ================================================= */
/* OFFER                                            */
/* ================================================= */

async function createOffer(peerId) {

    const connection =
        createPeerConnection(peerId)

    try {

        const offer =
            await connection.createOffer()

        await connection.setLocalDescription(offer)

        await sendSignal({

            type: "offer",

            from: clientId,

            to: peerId,

            offer

        })

    } catch (error) {

        console.error(
            "Offer hatası",
            error
        )

    }

}


/* ================================================= */
/* SIGNAL GÖNDER                                     */
/* ================================================= */

async function sendSignal(signal) {

    try {

        await fetch(
            "/api/signals",
            {

                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body: JSON.stringify({

                    roomCode,
                    signal

                })

            }
        )

    } catch (error) {

        console.error(
            "Signal hatası",
            error
        )

    }

}


/* ================================================= */
/* SIGNAL OKU                                       */
/* ================================================= */

async function pollSignals() {

    if (!roomCode) return

    try {

        const response =
            await fetch(
                `/api/signals/${encodeURIComponent(roomCode)}/${encodeURIComponent(clientId)}`
            )

        if (!response.ok) return

        const signals = await response.json()

        for (const signal of signals) {

            await handleSignal(signal)

        }

    } catch (error) {

        console.error(
            "Signal okuma hatası",
            error
        )

    }

}


/* ================================================= */
/* SIGNAL İŞLE                                      */
/* ================================================= */

async function handleSignal(signal) {

    const peerId = signal.from

    if (!peerId) return

    const connection =
        createPeerConnection(peerId)

    knownPeers.add(peerId)

    if (
        !document.getElementById(
            `participant-${peerId}`
        )
    ) {

        checkPeers()
    }


    if (signal.type === "offer") {

        await connection.setRemoteDescription(
            signal.offer
        )

        const answer =
            await connection.createAnswer()

        await connection.setLocalDescription(answer)

        await sendSignal({

            type: "answer",

            from: clientId,

            to: peerId,

            answer

        })

    }


    else if (signal.type === "answer") {

        await connection.setRemoteDescription(
            signal.answer
        )

    }


    else if (signal.type === "ice") {

        try {

            await connection.addIceCandidate(
                signal.candidate
            )

        } catch (error) {

            console.error(
                "ICE hatası",
                error
            )

        }

    }

}


/* ================================================= */
/* POLLING                                          */
/* ================================================= */

function startSignalPolling() {

    stopSignalPolling()

    signalTimer =
        setInterval(
            pollSignals,
            250
        )

}


function stopSignalPolling() {

    if (!signalTimer) return

    clearInterval(signalTimer)
    signalTimer = null

}


function startPeerPolling() {

    stopPeerPolling()

    checkPeers()

    peerTimer =
        setInterval(
            checkPeers,
            1500
        )

}


function stopPeerPolling() {

    if (!peerTimer) return

    clearInterval(peerTimer)
    peerTimer = null

}


/* ================================================= */
/* KATILIMCI EKLE                                   */
/* ================================================= */

function addParticipant(user) {

    if (
        document.getElementById(
            `participant-${user.clientId}`
        )
    ) return


    const element =
        document.createElement("div")

    element.className =
        "participant"

    element.id =
        `participant-${user.clientId}`


    element.innerHTML = `

        <div
            class="participant-avatar"
            id="avatar-${user.clientId}"
        >
            👤
        </div>

        <div class="participant-name">

            <span>
                ${escapeHtml(user.username)}
            </span>

            <span class="role-badge member">
                ÜYE
            </span>

            <span
                class="mic-status"
                id="mic-status-${user.clientId}"
            >
                🎙️
            </span>

        </div>
    `


    participants.appendChild(element)

    updateParticipantCount()

}


/* ================================================= */
/* KATILIMCI SAYISI                                 */
/* ================================================= */

function updateParticipantCount() {

    const count =
        participants.querySelectorAll(
            ".participant"
        ).length

    const counter =
        document.getElementById(
            "participantCount"
        )

    if (counter) {
        counter.textContent = count
    }

}


/* ================================================= */
/* HTML GÜVENLİĞİ                                   */
/* ================================================= */

function escapeHtml(text) {

    const div =
        document.createElement("div")

    div.textContent = text

    return div.innerHTML
}


/* ================================================= */
/* PEER SİL                                         */
/* ================================================= */

function removePeer(peerId) {

    if (peerConnections[peerId]) {

        peerConnections[peerId].close()

        delete peerConnections[peerId]
    }


    const participant =
        document.getElementById(
            `participant-${peerId}`
        )

    if (participant) {
        participant.remove()
    }


    const audio =
        document.getElementById(
            `audio-${peerId}`
        )

    if (audio) {
        audio.remove()
    }

    knownPeers.delete(peerId)

    updateParticipantCount()
}


/* ================================================= */
/* MİKROFON                                        */
/* ================================================= */

micButton.addEventListener("click", () => {

    if (!localStream) return

    microphoneEnabled =
        !microphoneEnabled

    localStream
        .getAudioTracks()
        .forEach(track => {

            track.enabled =
                microphoneEnabled

        })


    updateMicButton()

    if (!microphoneEnabled) {
        setSpeaking(false)
    }

})


function updateMicButton() {

    micButton.classList.toggle(
        "active",
        microphoneEnabled
    )

    micButton.classList.toggle(
        "off",
        !microphoneEnabled
    )


    micButton.innerHTML =
        microphoneEnabled

            ? `
                <span class="control-icon">
                    🎙️
                </span>

                <span>
                    Mikrofon Açık
                </span>
              `

            : `
                <span class="control-icon">
                    🔇
                </span>

                <span>
                    Mikrofon Kapalı
                </span>
              `


    localMicStatus.textContent =
        microphoneEnabled
            ? "🎙️"
            : "🔇"

}


/* ================================================= */
/* SES                                             */
/* ================================================= */

speakerButton.addEventListener("click", () => {

    speakerEnabled =
        !speakerEnabled

    document
        .querySelectorAll(
            "#remoteAudios audio"
        )
        .forEach(audio => {

            audio.muted =
                !speakerEnabled

        })

    updateSpeakerButton()

})


function updateSpeakerButton() {

    speakerButton.classList.toggle(
        "active",
        speakerEnabled
    )

    speakerButton.classList.toggle(
        "off",
        !speakerEnabled
    )


    speakerButton.innerHTML =
        speakerEnabled

            ? `
                <span class="control-icon">
                    🔊
                </span>

                <span>
                    Ses Açık
                </span>
              `

            : `
                <span class="control-icon">
                    🔇
                </span>

                <span>
                    Ses Kapalı
                </span>
              `

}


/* ================================================= */
/* EKRAN PAYLAŞIMI                                  */
/* ================================================= */

screenButton.addEventListener("click", async () => {

    try {

        if (!screenStream) {

            screenStream =
                await navigator.mediaDevices
                    .getDisplayMedia({

                        video: true,
                        audio: false

                    })


            const track =
                screenStream.getVideoTracks()[0]


            for (const peerId in peerConnections) {

                const connection =
                    peerConnections[peerId]

                const sender =
                    connection
                        .getSenders()
                        .find(
                            s =>
                                s.track &&
                                s.track.kind === "video"
                        )


                if (sender) {

                    await sender.replaceTrack(track)

                } else {

                    connection.addTrack(
                        track,
                        screenStream
                    )

                }

            }


            track.onended =
                stopScreenSharing


            screenButton.classList.add("active")

            screenButton.innerHTML = `
                <span class="control-icon">
                    🛑
                </span>

                <span>
                    Paylaşımı Durdur
                </span>
            `

        } else {

            stopScreenSharing()

        }

    } catch (error) {

        console.error(
            "Ekran paylaşım hatası",
            error
        )

    }

})


function stopScreenSharing() {

    if (!screenStream) return

    screenStream
        .getTracks()
        .forEach(track => track.stop())

    screenStream = null

    screenButton.classList.remove("active")

    screenButton.innerHTML = `
        <span class="control-icon">
            🖥️
        </span>

        <span>
            Ekran Paylaş
        </span>
    `

}


/* ================================================= */
/* SES ALGILAMA                                     */
/* ================================================= */

function startVoiceDetection() {

    if (!localStream) return

    try {

        audioContext =
            new (
                window.AudioContext ||
                window.webkitAudioContext
            )()

        const source =
            audioContext.createMediaStreamSource(
                localStream
            )

        localAnalyser =
            audioContext.createAnalyser()

        localAnalyser.fftSize = 256

        source.connect(localAnalyser)

        const data =
            new Uint8Array(
                localAnalyser.frequencyBinCount
            )


        function checkVolume() {

            if (!localAnalyser) return

            localAnalyser.getByteFrequencyData(data)

            let sum = 0

            for (const value of data) {
                sum += value
            }

            const average =
                sum / data.length

            const speaking =
                microphoneEnabled &&
                average > 18

            setSpeaking(speaking)

            localVolumeTimer =
                requestAnimationFrame(
                    checkVolume
                )

        }

        checkVolume()

    } catch (error) {

        console.error(
            "Ses algılama hatası",
            error
        )

    }

}


function setSpeaking(speaking) {

    if (!microphoneEnabled) {
        speaking = false
    }

    localParticipant.classList.toggle(
        "speaking",
        speaking
    )

    localMicStatus.classList.toggle(
        "speaking",
        speaking
    )

    localMicStatus.textContent =
        speaking
            ? "🟢"
            : microphoneEnabled
                ? "🎙️"
                : "🔇"

}


/* ================================================= */
/* KARŞI TARAF SES ALGILAMA                         */
/* ================================================= */

function startRemoteVoiceDetection(
    peerId,
    stream
) {

    try {

        const context =
            new (
                window.AudioContext ||
                window.webkitAudioContext
            )()

        const source =
            context.createMediaStreamSource(
                stream
            )

        const analyser =
            context.createAnalyser()

        analyser.fftSize = 256

        source.connect(analyser)

        const data =
            new Uint8Array(
                analyser.frequencyBinCount
            )


        function check() {

            const participant =
                document.getElementById(
                    `participant-${peerId}`
                )

            if (!participant) {

                context.close()
                return
            }

            analyser.getByteFrequencyData(data)

            let sum = 0

            for (const value of data) {
                sum += value
            }

            const average =
                sum / data.length

            const speaking =
                average > 18

            const status =
                document.getElementById(
                    `mic-status-${peerId}`
                )

            participant.classList.toggle(
                "speaking",
                speaking
            )

            if (status) {

                status.classList.toggle(
                    "speaking",
                    speaking
                )

                status.textContent =
                    speaking
                        ? "🟢"
                        : "🎙️"

            }

            requestAnimationFrame(check)

        }

        check()

    } catch (error) {

        console.error(
            "Karşı taraf ses algılama hatası",
            error
        )

    }

}


/* ================================================= */
/* ODA KODU KOPYALA                                 */
/* ================================================= */

copyRoomCode.addEventListener("click", async () => {

    try {

        await navigator.clipboard.writeText(
            roomCode
        )

        copyRoomCode.textContent = "✅"

        setTimeout(() => {

            copyRoomCode.textContent = "📋"

        }, 1200)

    } catch {

        alert(
            "Oda kodu: " + roomCode
        )

    }

})


/* ================================================= */
/* ODA AYARLARI                                     */
/* ================================================= */

roomSettingsButton.addEventListener("click", () => {

    roomSettingsModal.classList.remove("hidden")

})


closeRoomSettings.addEventListener("click", () => {

    roomSettingsModal.classList.add("hidden")

})


roomSettingsModal.addEventListener("click", event => {

    if (event.target === roomSettingsModal) {
        roomSettingsModal.classList.add("hidden")
    }

})


/* ================================================= */
/* SES SEVİYESİ                                     */
/* ================================================= */

volumeControl.addEventListener("input", () => {

    const value = volumeControl.value

    volumeValue.textContent =
        `${value}%`

    document
        .querySelectorAll(
            "#remoteAudios audio"
        )
        .forEach(audio => {

            audio.volume =
                Number(value) / 100

        })

})


/* ================================================= */
/* GÜRÜLTÜ ENGELLEME                                */
/* ================================================= */

noiseSuppression.addEventListener("change", () => {

    if (!localStream) return

    localStream
        .getAudioTracks()
        .forEach(track => {

            try {

                track.applyConstraints({

                    noiseSuppression:
                        noiseSuppression.checked,

                    echoCancellation: true,

                    autoGainControl: true

                })

            } catch {}

        })

})


/* ================================================= */
/* MİKROFON AYARLARI                                */
/* ================================================= */

microphoneSettings.addEventListener("click", () => {

    if (!localStream) {

        alert(
            "Önce bir sesli odaya gir"
        )

        return
    }

    alert(
        "Mikrofon aktif\n\n" +
        "Mikrofonu aşağıdaki butondan açıp kapatabilirsin"
    )

})


/* ================================================= */
/* HESAP AYARLARI                                   */
/* ================================================= */

accountSettingsButton.addEventListener("click", () => {

    accountSettingsModal.classList.remove("hidden")

})


mainAccountSettings.addEventListener("click", () => {

    accountSettingsModal.classList.remove("hidden")

})


closeAccountSettings.addEventListener("click", () => {

    accountSettingsModal.classList.add("hidden")

})


accountSettingsModal.addEventListener(
    "click",
    event => {

        if (event.target === accountSettingsModal) {

            accountSettingsModal.classList.add(
                "hidden"
            )

        }

    }
)


/* ================================================= */
/* PROFİL FOTOĞRAFI DEĞİŞTİR                         */
/* ================================================= */

changeProfilePhoto.addEventListener("click", () => {

    profileImage.click()

    accountSettingsModal.classList.add(
        "hidden"
    )

})


/* ================================================= */
/* İSİM DEĞİŞTİR                                    */
/* ================================================= */

changeUsername.addEventListener("click", () => {

    const newName =
        prompt(
            "Yeni kullanıcı adını yaz",
            username
        )

    if (!newName) return

    const cleanName =
        newName.trim()

    if (
        cleanName.length < 3 ||
        cleanName.length > 16
    ) {

        alert(
            "İsim 3 ile 16 karakter arasında olmalı"
        )

        return
    }

    username = cleanName

    displayUsername.textContent =
        username

    roomUsername.textContent =
        username

})


/* ================================================= */
/* FAVORİ OYUN                                     */
/* ================================================= */

settingsFavoriteGame.addEventListener(
    "change",
    () => {

        favoriteGameValue =
            settingsFavoriteGame.value

        displayGame.textContent =
            favoriteGameValue
                ? favoriteGameValue
                : ""

    }
)


/* ================================================= */
/* BİLGİ MODALLARI                                  */
/* ================================================= */

aboutButton.addEventListener("click", () => {

    infoTitle.textContent =
        "NexaChat Hakkında"

    infoText.textContent =
        "NexaChat arkadaşlarınla sesli iletişim kurabileceğin ve odalarda sohbet edebileceğin bir platformdur"

    infoModal.classList.remove("hidden")

})


whyButton.addEventListener("click", () => {

    infoTitle.textContent =
        "Neden NexaChat"

    infoText.textContent =
        "Basit hızlı ve arkadaşlarınla iletişim kurmaya odaklı bir sohbet deneyimi"

    infoModal.classList.remove("hidden")

})


closeInfoModal.addEventListener("click", () => {

    infoModal.classList.add("hidden")

})


infoModal.addEventListener("click", event => {

    if (event.target === infoModal) {
        infoModal.classList.add("hidden")
    }

})


/* ================================================= */
/* TEMA                                            */
/* ================================================= */

interfaceTheme.addEventListener("change", () => {

    const theme =
        interfaceTheme.value

    document.body.dataset.theme =
        theme

})


chatTheme.addEventListener("change", () => {

    chatMessages.dataset.theme =
        chatTheme.value

})


/* ================================================= */
/* CHAT                                            */
/* ================================================= */

chatForm.addEventListener("submit", event => {

    event.preventDefault()

    const message =
        chatInput.value.trim()

    if (!message) return

    addChatMessage(
        username,
        message,
        selectedImage
    )

    chatInput.value = ""

})


function addChatMessage(
    sender,
    message,
    image
) {

    const empty =
        chatMessages.querySelector(
            ".chat-empty"
        )

    if (empty) {
        empty.remove()
    }

    const messageElement =
        document.createElement("div")

    messageElement.className =
        "chat-message"


    const avatar =
        image
            ? `<img src="${image}">`
            : "👤"


    messageElement.innerHTML = `

        <div class="chat-avatar">
            ${avatar}
        </div>

        <div class="chat-message-body">

            <div class="chat-message-top">

                <span class="chat-username">
                    ${escapeHtml(sender)}
                </span>

                <span class="chat-time">
                    ${new Date().toLocaleTimeString(
                        "tr-TR",
                        {
                            hour: "2-digit",
                            minute: "2-digit"
                        }
                    )}
                </span>

            </div>

            <div class="chat-text">
                ${escapeHtml(message)}
            </div>

        </div>

    `


    chatMessages.appendChild(
        messageElement
    )

    chatMessages.scrollTop =
        chatMessages.scrollHeight

}


/* ================================================= */
/* ODADAN AYRIL                                     */
/* ================================================= */

leaveRoomButton.addEventListener(
    "click",
    leaveRoom
)

roomLeaveButton.addEventListener(
    "click",
    leaveRoom
)


async function leaveRoom() {

    stopSignalPolling()
    stopPeerPolling()

    stopScreenSharing()


    if (localVolumeTimer) {

        cancelAnimationFrame(
            localVolumeTimer
        )

        localVolumeTimer = null

    }


    if (audioContext) {

        try {
            await audioContext.close()
        } catch {}

        audioContext = null

    }


    if (localStream) {

        localStream
            .getTracks()
            .forEach(
                track => track.stop()
            )

        localStream = null

    }


    Object.keys(
        peerConnections
    ).forEach(
        removePeer
    )


    peerConnections = {}
    knownPeers.clear()


    participants
        .querySelectorAll(
            ".participant:not(#localParticipant)"
        )
        .forEach(
            element => element.remove()
        )


    remoteAudios.innerHTML = ""

    try {

        await fetch(
            "/api/rooms/leave",
            {

                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body: JSON.stringify({

                    roomCode,
                    clientId

                })

            }
        )

    } catch (error) {

        console.error(error)

    }


    roomCode = ""

    roomCodeDisplay.textContent =
        "------"

    roomScreen.classList.add("hidden")
    mainScreen.classList.remove("hidden")

    updateParticipantCount()

}


/* ================================================= */
/* SAYFA KAPANIRSA                                  */
/* ================================================= */

window.addEventListener(
    "beforeunload",
    () => {

        if (!roomCode) return

        const data =
            JSON.stringify({

                roomCode,
                clientId

            })


        navigator.sendBeacon(

            "/api/rooms/leave",

            new Blob(
                [data],
                {
                    type:
                        "application/json"
                }
            )

        )

    }
)


console.log(
    "NexaChat script.js başarıyla yüklendi"
)