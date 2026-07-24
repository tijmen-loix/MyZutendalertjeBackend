import express from 'express'
import mysql from 'mysql2/promise'
import cors from 'cors'
import dotenv from 'dotenv'

dotenv.config()

const app = express()
app.use(cors())
app.use(express.json())

const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
})

// Login endpoint
app.post('/login', async (req, res) => {
    const { email, wachtwoord } = req.body
    const [rows] = await db.query('SELECT * FROM users WHERE wachtwoord = ? AND email = ?', [wachtwoord, email])
    if (rows.length === 0) {
        return res.status(401).json({ error: 'Ongeldige code' })
    }
    res.json(rows[0])
})

app.post('/register', async (req, res) => {
    const {voornaam, naam, email, wachtwoord } = req.body
    await db.query('INSERT INTO users (voornaam, naam, email, wachtwoord, uurloon) VALUES (?,?,?,?, 0) ', [voornaam, naam, email, wachtwoord])
    const [rows] = await db.query('SELECT * FROM users WHERE wachtwoord = ? AND email = ?', [wachtwoord, email])
    if (rows.length === 0) {
        return res.status(401).json({ error: 'Ongeldige code' })
    }
    res.json(rows[0])
})


app.get('/shifts/:code', async (req, res) => {
    const { code } = req.params
    const [rows] = await db.query(
        `SELECT id, user_id, 
         DATE_FORMAT(datum, '%Y-%m-%d') as datum,
         startUur as startUur, 
         eindUur as eindUur 
         FROM shifts WHERE user_id = ?`,
        [code]
    )
    res.json(rows)
})

app.put('/users/:userId/uurloon', async (req, res) => {
    const { userId } = req.params
    const { uurloon } = req.body
    await db.query('UPDATE users SET uurloon = ? WHERE id = ?', [uurloon, userId])
    res.json({ message: 'Uurloon aangepast' })
})


app.get('/users', async (req, res) => {
    const [rows] = await db.query('SELECT * FROM users')
    res.json(rows)
})

app.post('/shifts', async (req, res) => {
    const { id, datum, startUur, eindUur } = req.body
    await db.query(
        'INSERT INTO shifts (user_id, datum, startUur, eindUur) VALUES (?, ?, ?, ?)',
        [id, datum, startUur, eindUur]
    )
    res.json({ message: 'Shift toegevoegd' })
})

app.get('/shifts', async (req, res ) => {
    const [rows] = await db.query(
        `SELECT s.id, s.user_id,
        u.voornaam,
         DATE_FORMAT(s.datum, '%Y-%m-%d') as datum,
         s.startUur as startUur, 
         s.eindUur as eindUur 
         FROM shifts s inner join users u on s.user_id = u.id`,
    )
    res.json(rows)
})

app.post('/delete', async (req, res) => {
    const { id } = req.body
    const { userId } =req.body
    await db.query('DELETE FROM shifts WHERE id = ? and user_id = ?', [id, userId])
    res.json({ message: 'Shift verwijderd' })
})

app.patch ('/shifts/:id', async (req, res) => {
    const { id } = req.params
    const { userId, datum, startUur, eindUur } = req.body
    await db.query(
        'UPDATE shifts SET datum = ?, startUur = ?, eindUur = ? WHERE id = ? and user_id = ?',
        [datum, startUur, eindUur, id, userId]
    )
    res.json({ message: 'Shift aangepast' })
})


app.listen(process.env.PORT, () => {
    console.log(`Server draait op http://localhost:${process.env.PORT}`)
})