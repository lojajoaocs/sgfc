import f from "session-file-store"

export const objectIncludesUser = {

    metaIndividual:true,
    capacidades:true,
    registrosCaixas:true,
    registrosDespesas:true,
    vendasDiretasColaboradores:{
        include:{
            vendaDireta:true,
            funcao:true,
        }
    },
    pontosExtrasColaboradores:{
        include:{
            pontoExtra:true,
            funcao:true,
        }
    },
    colaboradores:{
        include:{
            loja:true,
            funcao:true,
        }
    }
}

export const objectIncludesFuncao = {
    lojasColaboradores:{
        include:{
            loja:true,
            user:true,
            funcao:true,
        },
    },
    vendasDiretasColaboradores:{
        include:{
            vendaDireta:true,
            user:true,
            funcao:true,
        }
    },
    pontosExtrasColaboradores:{
        include:{
            pontoExtra:true,
            user:true,
            funcao:true,
        }
    }
   
}

/* {
                metaIndividual:true,
                capacidades:true,
                registrosCaixas:true,
                registrosDespesas:true,
                vendasDiretasColaboradores:{
                    include:{
                        vendaDireta:true,
                        funcao:true,
                    }
                },
                pontosExtrasColaboradores:{
                    include:{
                        pontoExtra:true,
                        funcao:true,
                    }
                },
                colaboradores:{
                    include:{
                        loja:true,
                        funcao:true,
                    }
                },
             
            }, */