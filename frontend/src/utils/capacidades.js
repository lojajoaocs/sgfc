export function capacidades(data) {
    let capacidades = [];

    if (data.capacidades || data.capacidades !== null || data.capacidades !== undefined) {
        data.forEach((item, index) => {
            if (item.capacidades.length > 0 || !item.capacidades === undefined) {
                item.capacidades.forEach((capacity) => {
                    capacidades.push(capacity.codigo);
                });
                //data[index].capacidades = capacidades;
            }
        });

    }
    return capacidades;
}