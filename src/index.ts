import { Hono } from 'hono'
import { cors } from 'hono/cors'

type Bindings = {
  DB: D1Database
}

const app = new Hono<{ Bindings: Bindings }>()

// Hỗ trợ CORS phục vụ kiểm thử cục bộ dễ dàng
app.use('/api/*', cors())

// Tải toàn bộ dữ liệu trạng thái của bé chỉ trong 1 request duy nhất (Blazing Fast!)
app.get('/api/state', async (c) => {
  try {
    // 1. Tải cấu hình cài đặt
    const settingsRaw = await c.env.DB.prepare("SELECT * FROM settings").all()
    const settingsMap: Record<string, string> = {}
    settingsRaw.results.forEach((row: any) => {
      settingsMap[row.key] = row.value
    })

    // 2. Tải thời khóa biểu
    const scheduleRaw = await c.env.DB.prepare("SELECT * FROM schedule").all()

    // 3. Tải danh sách Todo
    const todosRaw = await c.env.DB.prepare("SELECT * FROM todos").all()
    const todosFormatted = todosRaw.results.map((t: any) => ({
      ...t,
      completed_dates: t.completed_dates ? JSON.parse(t.completed_dates) : []
    }))

    // 4. Tải dòng thời gian sinh hoạt
    const routineRaw = await c.env.DB.prepare("SELECT * FROM routine").all()

    // 5. Tải ghi chú
    const notesRaw = await c.env.DB.prepare("SELECT * FROM notes").all()

    // 6. Tải sự kiện lịch tháng
    const eventsRaw = await c.env.DB.prepare("SELECT * FROM events").all()

    // 7. Tải các cuộc thi
    const competitionsRaw = await c.env.DB.prepare("SELECT * FROM competitions").all()

    return c.json({
      childName: settingsMap['childName'] || 'Bé Hannah',
      avatar: settingsMap['avatar'] || '🦄',
      theme: settingsMap['theme'] || 'pink',
      icalUrl: settingsMap['icalUrl'] || '',
      schedule: scheduleRaw.results,
      todos: todosFormatted,
      routine: routineRaw.results,
      notes: notesRaw.results,
      events: eventsRaw.results,
      competitions: competitionsRaw.results
    })
  } catch (err: any) {
    return c.json({ error: "Lỗi tải dữ liệu", details: err.message }, 500)
  }
})

app.post('/api/settings', async (c) => {
  const body = await c.req.json()
  const queries = []

  if (body.childName !== undefined) {
    queries.push(c.env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('childName', ?)").bind(body.childName))
  }
  if (body.avatar !== undefined) {
    queries.push(c.env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('avatar', ?)").bind(body.avatar))
  }
  if (body.theme !== undefined) {
    queries.push(c.env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('theme', ?)").bind(body.theme))
  }
  if (body.icalUrl !== undefined) {
    queries.push(c.env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('icalUrl', ?)").bind(body.icalUrl))
  }

  if (queries.length > 0) {
    await c.env.DB.batch(queries)
  }
  return c.json({ success: true })
})

app.post('/api/schedule', async (c) => {
  const { day_of_week, subject_name, time_range, type, color } = await c.req.json()
  const result = await c.env.DB.prepare(
    "INSERT INTO schedule (day_of_week, subject_name, time_range, type, color) VALUES (?, ?, ?, ?, ?) RETURNING id"
  ).bind(day_of_week, subject_name, time_range, type, color).first()
  return c.json({ success: true, id: result?.id })
})

app.delete('/api/schedule/:id', async (c) => {
  const id = c.req.param('id')
  await c.env.DB.prepare("DELETE FROM schedule WHERE id = ?").bind(id).run()
  return c.json({ success: true })
})

app.post('/api/todos', async (c) => {
  const { task_name, repeat, day_of_week, due_date } = await c.req.json()
  const result = await c.env.DB.prepare(
    "INSERT INTO todos (task_name, repeat, day_of_week, due_date, completed_dates) VALUES (?, ?, ?, ?, '[]') RETURNING id"
  ).bind(task_name, repeat, day_of_week || null, due_date || null).first()
  return c.json({ success: true, id: result?.id })
})

app.put('/api/todos/:id/toggle', async (c) => {
  const id = c.req.param('id')
  const { completed_dates } = await c.req.json() // Mảng JSON String đã cập nhật từ Client
  await c.env.DB.prepare(
    "UPDATE todos SET completed_dates = ? WHERE id = ?"
  ).bind(JSON.stringify(completed_dates), id).run()
  return c.json({ success: true })
})

app.delete('/api/todos/:id', async (c) => {
  const id = c.req.param('id')
  await c.env.DB.prepare("DELETE FROM todos WHERE id = ?").bind(id).run()
  return c.json({ success: true })
})

app.post('/api/routine', async (c) => {
  const { time, activity, icon } = await c.req.json()
  const result = await c.env.DB.prepare(
    "INSERT INTO routine (time, activity, icon) VALUES (?, ?, ?) RETURNING id"
  ).bind(time, activity, icon).first()
  return c.json({ success: true, id: result?.id })
})

app.delete('/api/routine/:id', async (c) => {
  const id = c.req.param('id')
  await c.env.DB.prepare("DELETE FROM routine WHERE id = ?").bind(id).run()
  return c.json({ success: true })
})

app.post('/api/notes', async (c) => {
  const { content, color } = await c.req.json()
  const result = await c.env.DB.prepare(
    "INSERT INTO notes (content, color) VALUES (?, ?) RETURNING id"
  ).bind(content, color).first()
  return c.json({ success: true, id: result?.id })
})

app.put('/api/notes/:id', async (c) => {
  const id = c.req.param('id')
  const { content, color } = await c.req.json()
  await c.env.DB.prepare(
    "UPDATE notes SET content = COALESCE(?, content), color = COALESCE(?, color) WHERE id = ?"
  ).bind(content || null, color || null, id).run()
  return c.json({ success: true })
})

app.delete('/api/notes/:id', async (c) => {
  const id = c.req.param('id')
  await c.env.DB.prepare("DELETE FROM notes WHERE id = ?").bind(id).run()
  return c.json({ success: true })
})

app.post('/api/events', async (c) => {
  const { title, date, color } = await c.req.json()
  const result = await c.env.DB.prepare(
    "INSERT INTO events (title, date, color) VALUES (?, ?, ?) RETURNING id"
  ).bind(title, date, color).first()
  return c.json({ success: true, id: result?.id })
})

app.post('/api/events/batch', async (c) => {
  try {
    const events = await c.req.json()
    if (!Array.isArray(events) || events.length === 0) return c.json({ success: true, count: 0 })
    
    const statements = events.map((e: any) => 
      c.env.DB.prepare("INSERT INTO events (title, date, color) VALUES (?, ?, ?)").bind(e.title, e.date, e.color || 'blue')
    )
    await c.env.DB.batch(statements)
    return c.json({ success: true, count: events.length })
  } catch (err: any) {
    return c.json({ error: "Lỗi lưu batch events", details: err.message }, 500)
  }
})

app.delete('/api/events/:id', async (c) => {
  const id = c.req.param('id')
  await c.env.DB.prepare("DELETE FROM events WHERE id = ?").bind(id).run()
  return c.json({ success: true })
})

app.post('/api/competitions', async (c) => {
  const { name, date, time, goal, status, icon } = await c.req.json()
  const result = await c.env.DB.prepare(
    "INSERT INTO competitions (name, date, time, goal, status, icon) VALUES (?, ?, ?, ?, ?, ?) RETURNING id"
  ).bind(name, date, time || null, goal, status, icon).first()
  return c.json({ success: true, id: result?.id })
})

app.put('/api/competitions/:id', async (c) => {
  const id = c.req.param('id')
  const { status } = await c.req.json()
  await c.env.DB.prepare(
    "UPDATE competitions SET status = ? WHERE id = ?"
  ).bind(status, id).run()
  return c.json({ success: true })
})

app.delete('/api/competitions/:id', async (c) => {
  const id = c.req.param('id')
  await c.env.DB.prepare("DELETE FROM competitions WHERE id = ?").bind(id).run()
  return c.json({ success: true })
})
export default app