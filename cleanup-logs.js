import fs from 'fs';
import path from 'path';

const filesToClean = [
    'backend/controller/user.controller.js',
    'backend/controller/metaIndividualVenda.controller.js',
    'frontend/src/hooks/useMetaIndividualVendas.js',
    'frontend/src/components/modal/HistoricoVendasIndividualModal.jsx',
    'frontend/src/components/modal/UserProfileModal.jsx',
    'frontend/src/pages/historicoVendasIndividual/HistoricoVendasIndividualPage.jsx'
];

const debugPatterns = [
    /console\.log\(.*[🔥🎯🔍📋🔄🏁🎉🏪📦📤✅❌].*\);?\s*\n?/g,
    /console\.log\('🔄 Hook useMetasIndividuais.*\);?\s*\n?/g,
    /console\.log\('📊 Todas as metas.*\);?\s*\n?/g,
    /console\.log\('🎯 Meta.*\);?\s*\n?/g
];

for (const file of filesToClean) {
    const filePath = path.join(process.cwd(), file);
    if (fs.existsSync(filePath)) {
        try {
            let content = fs.readFileSync(filePath, 'utf8');
            
            // Remove debug logs
            for (const pattern of debugPatterns) {
                content = content.replace(pattern, '');
            }
            
            // Clean up empty lines
            content = content.replace(/\n\s*\n\s*\n/g, '\n\n');
            
            fs.writeFileSync(filePath, content, 'utf8');
            console.log(`✅ Cleaned: ${file}`);
        } catch (error) {
            console.log(`❌ Error cleaning ${file}:`, error.message);
        }
    }
}

console.log('🧹 Limpeza concluída!');
