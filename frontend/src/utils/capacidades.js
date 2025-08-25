export function capacidades(capacidades) {
    let capacidadesArray = [];

    if(!capacidades || capacidades.length === 0) {
        return capacidadesArray;
    }

    capacidades.forEach((capacidadeItem) => {
        if (capacidadeItem && capacidadeItem.codigo) {
            capacidadesArray.push(capacidadeItem.codigo);
        }
    });
    
    return capacidadesArray;
}