import express from "express"
import cors from "cors"
import { MongoClient, ObjectId } from "mongodb"
import dotenv from "dotenv"

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

// Middleware
app.use(cors())
app.use(express.json())

// MongoDB connection
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb+srv://ismail:ismail123@cluster0.t63ghmf.mongodb.net/?appName=Cluster0"
const client = new MongoClient(MONGODB_URI)

let db: any
let useInMemory = false
let inMemoryEmployees: any[] = []

// Connect to MongoDB
async function connectDB() {
  try {
    console.log("[v0] Attempting to connect to MongoDB...")
    await client.connect()
    db = client.db("veda-office")
    console.log("✅ Connected to MongoDB successfully!")
    useInMemory = false
  } catch (error) {
    console.error("❌ MongoDB connection error:", error)
    console.log("⚠️  Falling back to in-memory storage for development")
    useInMemory = true
    // Add some sample data
    inMemoryEmployees = [
      {
        id: "1",
        name: "Sample Employee",
        designation: "Developer",
        department: "Engineering",
        phone: "+1234567890",
        avatar: "",
        status: "online",
      },
    ]
  }
}

// GET all employees
app.get("/api/employees", async (req, res) => {
  try {
    console.log("[v0] GET /api/employees called")

    if (useInMemory) {
      console.log(`[v0] Using in-memory storage, found ${inMemoryEmployees.length} employees`)
      return res.json(inMemoryEmployees)
    }

    const employees = await db.collection("employees").find({}).toArray()
    console.log(`[v0] Found ${employees.length} employees from MongoDB`)

    const formattedEmployees = employees.map((emp: any) => ({
      id: emp._id.toString(),
      name: emp.name,
      designation: emp.designation,
      department: emp.department,
      phone: emp.phone,
      avatar: emp.avatar || "",
      status: emp.status || "offline",
    }))

    res.json(formattedEmployees)
  } catch (error) {
    console.error("[v0] Error fetching employees:", error)
    res.status(500).json({ error: "Failed to fetch employees", details: error.message })
  }
})

// POST new employee
app.post("/api/employees", async (req, res) => {
  try {
    console.log("[v0] POST /api/employees called with:", req.body)
    const { name, designation, department, phone } = req.body

    if (!name || !designation || !department || !phone) {
      return res.status(400).json({ error: "Missing required fields" })
    }

    const newEmployee = {
      name,
      designation,
      department,
      phone,
      avatar: "",
      status: "online",
      createdAt: new Date(),
    }

    if (useInMemory) {
      const empWithId = {
        id: Date.now().toString(),
        ...newEmployee,
      }
      inMemoryEmployees.push(empWithId)
      console.log("[v0] Employee added to in-memory storage")
      return res.json(empWithId)
    }

    const result = await db.collection("employees").insertOne(newEmployee)
    console.log("[v0] Employee created with ID:", result.insertedId)

    const insertedEmployee = {
      id: result.insertedId.toString(),
      ...newEmployee,
    }

    res.json(insertedEmployee)
  } catch (error) {
    console.error("[v0] Error adding employee:", error)
    res.status(500).json({ error: "Failed to add employee", details: error.message })
  }
})

// DELETE employee
app.delete("/api/employees/:id", async (req, res) => {
  try {
    const { id } = req.params
    console.log("[v0] DELETE /api/employees/:id called with:", id)

    if (!id) {
      return res.status(400).json({ error: "Invalid employee ID" })
    }

    if (useInMemory) {
      const index = inMemoryEmployees.findIndex((emp) => emp.id === id)
      if (index !== -1) {
        inMemoryEmployees.splice(index, 1)
        console.log("[v0] Employee deleted from in-memory storage")
      }
      return res.json({ success: true })
    }

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid employee ID format" })
    }

    await db.collection("employees").deleteOne({ _id: new ObjectId(id) })
    console.log("[v0] Employee deleted successfully")

    res.json({ success: true })
  } catch (error) {
    console.error("[v0] Error deleting employee:", error)
    res.status(500).json({ error: "Failed to delete employee", details: error.message })
  }
})

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    storage: useInMemory ? "in-memory" : "mongodb",
    timestamp: new Date().toISOString(),
  })
})

export default app

if (process.env.NODE_ENV !== "production") {
  connectDB().then(() => {
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`)
      console.log(`📊 Storage mode: ${useInMemory ? "In-Memory (Development)" : "MongoDB"}`)
    })
  })
} else {
  // Connect to DB on module load for serverless
  connectDB()
}
