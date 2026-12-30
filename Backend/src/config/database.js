import mongoose from 'mongoose'

export default async function connectDatabase() {
  const { MONGODB_URI: uri } = process.env
  if (!uri) throw new Error('MONGODB_URI is required')

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  })
  console.log(`MongoDB connected: ${mongoose.connection.name}`)
}
