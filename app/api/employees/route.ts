import { type NextRequest, NextResponse } from "next/server"
import { MongoClient } from "mongodb"

const MONGODB_URI =
  process.env.MONGODB_URI ||
  "mongodb+srv://ismail:ismail123@cluster0.t63ghmf.mongodb.net/veda-office?retryWrites=true&w=majority"

let cachedClient: MongoClient | null = null
let cachedDb: any = null

async function connectToDatabase() {
  if (cachedClient && cachedDb) {
    return { client: cachedClient, db: cachedDb }
  }

  const client = new MongoClient(MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  })
  await client.connect()
  const db = client.db("veda-office")

  cachedClient = client
  cachedDb = db

  return { client, db }
}

export async function GET() {
  try {
    const { db } = await connectToDatabase()

    const employees = await db.collection("employees").find({}).toArray()

    const formattedEmployees = employees.map((emp: any) => ({
      id: emp._id.toString(),
      name: emp.name,
      designation: emp.designation,
      department: emp.department,
      phone: emp.phone,
      avatar: emp.avatar || "",
      status: emp.status || "offline",
    }))

    return NextResponse.json(formattedEmployees, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    })
  } catch (error) {
    console.error("[v0] API Error:", error)
    return NextResponse.json({ error: "Internal server error", details: (error as Error).message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { db } = await connectToDatabase()
    const body = await request.json()
    const { name, designation, department, phone } = body

    if (!name || !designation || !department || !phone) {
      console.log("[v0] Missing fields:", { name, designation, department, phone })
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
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

    console.log("[v0] Creating employee:", newEmployee)
    const result = await db.collection("employees").insertOne(newEmployee)

    const insertedEmployee = {
      id: result.insertedId.toString(),
      ...newEmployee,
    }

    console.log("[v0] Employee created successfully:", insertedEmployee.id)
    return NextResponse.json(insertedEmployee, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    })
  } catch (error) {
    console.error("[v0] API Error:", error)
    return NextResponse.json({ error: "Internal server error", details: (error as Error).message }, { status: 500 })
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  })
}
