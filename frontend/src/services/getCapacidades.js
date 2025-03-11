export default function getCapacidades (capacidades) {
    try {
        let capacidadesArray = [];
        capacidades.forEach((item) => (
              capacidadesArray.push(item.codigo))
            );
        console.log('CAPACIDADES', capacidades)
        return capacidadesArray;
    } catch (error) {
        console.error('Error getting capacidades:', error);
        throw error;
    }
};