import { getAllVendasIndividuais } from './backend/controller/metaIndividualVenda.controller.js';

// Mock req, res, next
const req = {};
const res = {
    status: (code) => ({
        json: (data) => {
            console.log(`Status: ${code}`);
            console.log('Data:', JSON.stringify(data, null, 2));
            return data;
        }
    })
};
const next = (error) => {
    console.error('Error in next:', error);
};

console.log('🧪 Testando getAllVendasIndividuais...');
await getAllVendasIndividuais(req, res, next);
