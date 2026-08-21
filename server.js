const express = require("express")
const path = require("path")

const app = express()

app.use(express.json({
    limit: "1mb"
}))

app.use(express.static(
    path.join(__dirname, "public")
))

const rooms = new Map()

const MAX_USERS = 30

function cleanCode(code) {
    return String(code || "")
        .trim()
        .toUpperCase()
}


/* ============================= */
/* ODA OLUŞTUR */
/* ============================= */

app.post("/api/rooms", (req, res) => {

    const roomCode = cleanCode(req.body.roomCode)

    if (!/^[A-Z0-9]{6}$/.test(roomCode)) {
        return res.status(400).json({
            error: "Geçersiz oda kodu"
        })
    }

    if (rooms.has(roomCode)) {
        return res.status(409).json({
            error: "Bu oda zaten mevcut"
        })
    }

    rooms.set(roomCode, {
        ownerId: null,
        users: new Map(),
        signals: [],
        messages: [],
        messageId: 0
    })

    res.json({
        success: true,
        roomCode
    })
})


/* ============================= */
/* ODA VAR MI */
/* ============================= */

app.get("/api/rooms/:roomCode", (req, res) => {

    const roomCode = cleanCode(req.params.roomCode)

    const room = rooms.get(roomCode)

    if (!room) {
        return res.status(404).json({
            error: "Oda bulunamadı"
        })
    }

    res.json({
        exists: true,
        userCount: room.users.size,
        maxUsers: MAX_USERS
    })
})


/* ============================= */
/* KULLANICI ODAYA GİR */
/* ============================= */

app.post("/api/rooms/register", (req, res) => {

    const {
        roomCode,
        clientId,
        username,
        avatar
    } = req.body

    if (!roomCode || !clientId || !username) {
        return res.status(400).json({
            error: "Eksik bilgi"
        })
    }

    const code = cleanCode(roomCode)

    const room = rooms.get(code)

    if (!room) {
        return res.status(404).json({
            error: "Oda bulunamadı"
        })
    }

    if (
        !room.users.has(clientId) &&
        room.users.size >= MAX_USERS
    ) {
        return res.status(403).json({
            error: "Oda dolu",
            maxUsers: MAX_USERS
        })
    }

    const isOwner =
        !room.ownerId

    if (isOwner) {
        room.ownerId = clientId
    }

    const existingUser = room.users.get(clientId)

    room.users.set(clientId, {

        clientId,

        username:
            String(username)
                .substring(0, 16),

        avatar:
            avatar || null,

        role:
            isOwner || existingUser?.role === "owner"
                ? "owner"
                : "member",

        lastSeen:
            Date.now()
    })

    /* giriş mesajı */

    if (!existingUser) {

        room.messageId++

        room.messages.push({

            id: room.messageId,

            type: "system",

            text:
                `${username} odaya katıldı`,

            timestamp:
                Date.now()
        })
    }

    res.json({
        success: true,
        role:
            room.users.get(clientId).role,
        userCount:
            room.users.size
    })
})


/* ============================= */
/* ODA KULLANICILARI */
/* ============================= */

app.get(
    "/api/rooms/:roomCode/users",
    (req, res) => {

        const code =
            cleanCode(req.params.roomCode)

        const room =
            rooms.get(code)

        if (!room) {
            return res.status(404).json({
                error: "Oda bulunamadı"
            })
        }

        const now = Date.now()

        for (const user of room.users.values()) {

            if (
                now - user.lastSeen > 60000
            ) {

                room.users.delete(
                    user.clientId
                )
            }
        }

        res.json(
            Array.from(
                room.users.values()
            )
        )
    }
)


/* ============================= */
/* CHAT MESAJI GÖNDER */
/* ============================= */

app.post(
    "/api/rooms/:roomCode/messages",
    (req, res) => {

        const code =
            cleanCode(req.params.roomCode)

        const room =
            rooms.get(code)

        if (!room) {
            return res.status(404).json({
                error: "Oda bulunamadı"
            })
        }

        const {
            clientId,
            text
        } = req.body

        if (!clientId || !text) {
            return res.status(400).json({
                error: "Eksik mesaj"
            })
        }

        const user =
            room.users.get(clientId)

        if (!user) {
            return res.status(403).json({
                error: "Bu kullanıcı odada değil"
            })
        }

        const messageText =
            String(text)
                .trim()
                .substring(0, 500)

        if (!messageText) {
            return res.status(400).json({
                error: "Boş mesaj"
            })
        }

        room.messageId++

        const message = {

            id:
                room.messageId,

            type:
                "message",

            clientId,

            username:
                user.username,

            avatar:
                user.avatar,

            text:
                messageText,

            timestamp:
                Date.now()
        }

        room.messages.push(message)

        /* Son 100 mesajı tut */

        if (room.messages.length > 100) {
            room.messages =
                room.messages.slice(-100)
        }

        res.json({
            success: true,
            message
        })
    }
)


/* ============================= */
/* CHAT MESAJLARINI AL */
/* ============================= */

app.get(
    "/api/rooms/:roomCode/messages",
    (req, res) => {

        const code =
            cleanCode(req.params.roomCode)

        const room =
            rooms.get(code)

        if (!room) {
            return res.status(404).json({
                error: "Oda bulunamadı"
            })
        }

        const after =
            Number(req.query.after || 0)

        const messages =
            room.messages.filter(
                message =>
                    message.id > after
            )

        res.json(messages)
    }
)


/* ============================= */
/* SIGNAL GÖNDER */
/* ============================= */

app.post("/api/signals", (req, res) => {

    const {
        roomCode,
        signal
    } = req.body

    if (!roomCode || !signal) {
        return res.status(400).json({
            error: "Eksik signal"
        })
    }

    const code =
        cleanCode(roomCode)

    const room =
        rooms.get(code)

    if (!room) {
        return res.status(404).json({
            error: "Oda bulunamadı"
        })
    }

    const target =
        room.users.get(signal.to)

    if (!target) {
        return res.status(404).json({
            error: "Kullanıcı bulunamadı"
        })
    }

    target.lastSeen = Date.now()

    room.signals.push({

        id:
            Math.random()
                .toString(36)
                .substring(2),

        to:
            signal.to,

        signal
    })

    res.json({
        success: true
    })
})


/* ============================= */
/* SIGNAL AL */
/* ============================= */

app.get(
    "/api/signals/:roomCode/:clientId",
    (req, res) => {

        const code =
            cleanCode(req.params.roomCode)

        const clientId =
            req.params.clientId

        const room =
            rooms.get(code)

        if (!room) {
            return res.status(404).json({
                error: "Oda bulunamadı"
            })
        }

        const signals =
            room.signals.filter(
                signal =>
                    signal.to === clientId
            )

        room.signals =
            room.signals.filter(
                signal =>
                    signal.to !== clientId
            )

        const user =
            room.users.get(clientId)

        if (user) {
            user.lastSeen = Date.now()
        }

        res.json(
            signals.map(
                signal =>
                    signal.signal
            )
        )
    }
)


/* ============================= */
/* ODADAN AYRIL */
/* ============================= */

app.post("/api/rooms/leave", (req, res) => {

    const {
        roomCode,
        clientId
    } = req.body

    if (!roomCode || !clientId) {
        return res.json({
            success: true
        })
    }

    const code =
        cleanCode(roomCode)

    const room =
        rooms.get(code)

    if (!room) {
        return res.json({
            success: true
        })
    }

    const user =
        room.users.get(clientId)

    if (user) {

        room.messageId++

        room.messages.push({

            id:
                room.messageId,

            type:
                "system",

            text:
                `${user.username} odadan ayrıldı`,

            timestamp:
                Date.now()
        })
    }

    room.users.delete(clientId)

    room.signals =
        room.signals.filter(
            signal =>
                signal.to !== clientId &&
                signal.signal?.from !== clientId
        )

    /* Kurucu çıkarsa yeni kurucu */

    if (
        clientId === room.ownerId &&
        room.users.size > 0
    ) {

        const nextOwner =
            room.users.values().next().value

        room.ownerId =
            nextOwner.clientId

        nextOwner.role =
            "owner"

        room.messageId++

        room.messages.push({

            id:
                room.messageId,

            type:
                "system",

            text:
                `${nextOwner.username} artık kurucu`,

            timestamp:
                Date.now()
        })
    }

    if (room.users.size === 0) {
        rooms.delete(code)
    }

    res.json({
        success: true
    })
})


/* ============================= */
/* SUNUCU */
/* ============================= */

const PORT = 3000

app.listen(PORT, () => {

    console.log(
        `NexaChat hazır: http://localhost:${PORT}`
    )

})