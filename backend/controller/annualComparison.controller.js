import prisma from '../db/db.js';
import { centsToMoney } from '../services/moneytocents.service.js';

/**
 * Get annual comparison data for charts
 * Returns monthly totals (receita + despesas) for specified years
 */
export const getAnnualComparisonData = async (req, res) => {
    try {
        const { years = [new Date().getFullYear(), new Date().getFullYear() - 1] } = req.query;
        const yearArray = Array.isArray(years) ? years.map(Number) : [Number(years)];
        
        console.log('=== ANNUAL COMPARISON DEBUG ===');
        console.log('Raw query params:', req.query);
        console.log('Years from query:', years);
        console.log('Year array:', yearArray);
        console.log('Fetching annual comparison for years:', yearArray);

        const annualData = await Promise.all(
            yearArray.map(async (year) => {
                // Get all records for the year
                const [caixaRecords, despesaRecords] = await Promise.all([
                    prisma.registro_caixa.findMany({
                        where: {
                            data: {
                                gte: new Date(`${year}-01-01`),
                                lte: new Date(`${year}-12-31T23:59:59`)
                            }
                        },
                        select: {
                            valor: true,
                            data: true
                        }
                    }),
                    prisma.registro_despesa.findMany({
                        where: {
                            data: {
                                gte: new Date(`${year}-01-01`),
                                lte: new Date(`${year}-12-31T23:59:59`)
                            }
                        },
                        select: {
                            valor: true,
                            data: true
                        }
                    })
                ]);

                // Calculate monthly totals (receita total = receita + despesas)
                // Note: values in database are stored in cents, convert them to proper decimal values
                const monthlyTotals = Array(12).fill(0);

                // Add receita (caixa) - convert from cents to decimal
                caixaRecords.forEach(record => {
                    const month = new Date(record.data).getMonth();
                    monthlyTotals[month] += (Number(record.valor) || 0) / 100;
                });

                // Add despesas - convert from cents to decimal
                despesaRecords.forEach(record => {
                    const month = new Date(record.data).getMonth();
                    monthlyTotals[month] += (Number(record.valor) || 0) / 100;
                });

                const totalRecords = caixaRecords.length + despesaRecords.length;
                const totalValue = monthlyTotals.reduce((sum, month) => sum + month, 0);

                return {
                    year,
                    monthlyTotals,
                    hasData: totalRecords > 0,
                    totalRecords,
                    totalValue,
                    caixaRecords: caixaRecords.length,
                    despesaRecords: despesaRecords.length
                };
            })
        );

        console.log('Annual comparison data:', annualData.map(y => ({
            year: y.year,
            hasData: y.hasData,
            totalRecords: y.totalRecords,
            totalValue: y.totalValue
        })));

        res.status(200).json({
            success: true,
            data: annualData
        });

    } catch (error) {
        console.error('Error fetching annual comparison data:', error);
        res.status(500).json({
            success: false,
            error: 'Erro ao buscar dados de comparação anual',
            details: error.message
        });
    }
};

/**
 * Check which years have historical data available
 * Returns availability for last 4 years
 */
export const getHistoricalDataAvailability = async (req, res) => {
    try {
        const currentYear = new Date().getFullYear();
        const yearsToCheck = [currentYear, currentYear - 1, currentYear - 2, currentYear - 3];
        
        console.log('Checking data availability for years:', yearsToCheck);

        const availability = await Promise.all(
            yearsToCheck.map(async (year) => {
                const [caixaCount, despesaCount] = await Promise.all([
                    prisma.registro_caixa.count({
                        where: {
                            data: {
                                gte: new Date(`${year}-01-01`),
                                lte: new Date(`${year}-12-31T23:59:59`)
                            }
                        }
                    }),
                    prisma.registro_despesa.count({
                        where: {
                            data: {
                                gte: new Date(`${year}-01-01`),
                                lte: new Date(`${year}-12-31T23:59:59`)
                            }
                        }
                    })
                ]);

                return {
                    year,
                    hasData: caixaCount + despesaCount > 0,
                    caixaCount,
                    despesaCount,
                    totalRecords: caixaCount + despesaCount
                };
            })
        );

        console.log('Data availability:', availability);

        res.status(200).json({
            success: true,
            data: availability
        });

    } catch (error) {
        console.error('Error checking historical data availability:', error);
        res.status(500).json({
            success: false,
            error: 'Erro ao verificar disponibilidade de dados históricos',
            details: error.message
        });
    }
};
