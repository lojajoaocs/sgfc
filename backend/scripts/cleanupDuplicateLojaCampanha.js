import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function cleanupDuplicateLojaCampanha() {
  try {
    console.log('Starting cleanup of duplicate LojaCampanha records...');
    
    // Get all unique loja_id + campanha_id combinations
    const uniqueCombinations = await prisma.$queryRaw`
      SELECT loja_id, campanha_id, COUNT(*) as count, MIN(id) as keep_id
      FROM loja_campanhas
      GROUP BY loja_id, campanha_id
      HAVING COUNT(*) > 1
    `;
    
    console.log(`Found ${uniqueCombinations.length} combinations with duplicates.`);
    
    // Process each combination with duplicates
    for (const combo of uniqueCombinations) {
      console.log(`Processing combination: loja_id=${combo.loja_id}, campanha_id=${combo.campanha_id}`);
      
      // Get all records for this combination
      const records = await prisma.loja_campanha.findMany({
        where: {
          loja_id: combo.loja_id,
          campanha_id: combo.campanha_id
        },
        include: {
          metas: true
        }
      });
      
      // Sort by created_at to keep the oldest one
      records.sort((a, b) => a.created_at.getTime() - b.created_at.getTime());
      
      // The record to keep
      const keepRecord = records[0];
      console.log(`Keeping record with id=${keepRecord.id}`);
      
      // Records to delete
      const deleteRecords = records.slice(1);
      console.log(`Will delete ${deleteRecords.length} duplicate records`);
      
      // Update metas to point to the record we're keeping
      for (const record of deleteRecords) {
        if (record.metas.length > 0) {
          console.log(`Updating ${record.metas.length} metas from record ${record.id} to point to ${keepRecord.id}`);
          
          await prisma.meta.updateMany({
            where: {
              loja_campanha_id: record.id
            },
            data: {
              loja_campanha_id: keepRecord.id
            }
          });
        }
        
        // Delete the duplicate record
        await prisma.loja_campanha.delete({
          where: {
            id: record.id
          }
        });
        
        console.log(`Deleted record with id=${record.id}`);
      }
    }
    
    console.log('Cleanup completed successfully!');
  } catch (error) {
    console.error('Error during cleanup:', error);
  } finally {
    await prisma.$disconnect();
  }
}

cleanupDuplicateLojaCampanha();
