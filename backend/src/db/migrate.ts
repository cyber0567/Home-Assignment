import fs from 'fs';
import path from 'path';
import pool from './connection';

async function migrate() {
  const client = await pool.connect();
  
  try {
    // Try to find schema.sql in dist or src directory
    let schemaPath = path.join(__dirname, 'schema.sql');
    if (!fs.existsSync(schemaPath)) {
      // Try src directory (for development)
      schemaPath = path.join(__dirname, '../db/schema.sql');
    }
    
    if (!fs.existsSync(schemaPath)) {
      throw new Error(`Schema file not found at ${schemaPath}`);
    }
    
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    await client.query('BEGIN');
    await client.query(schema);
    await client.query('COMMIT');
    
    console.log('Database migration completed successfully');
  } catch (error: any) {
    await client.query('ROLLBACK').catch(() => {}); // Ignore rollback errors
    // If error is about table already existing, that's okay (idempotent)
    if (error?.message?.includes('already exists')) {
      console.log('Tables already exist, skipping migration');
      return;
    }
    console.error('Migration failed:', error);
    throw error;
  } finally {
    client.release();
  }
}

migrate()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
