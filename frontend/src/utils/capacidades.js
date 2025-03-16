export function capacidades(capacidades) {
    let capacidadesArray = [];

    if(!capacidades.length > 0) {
        return capacidadesArray;
    }

    if (capacidades || capacidades !== null || capacidades !== undefined) {
        capacidades.forEach((capacidadeItem) => {
                capacidadesArray.push(capacidadeItem.codigo);
        })
    }
    return capacidadesArray;
}