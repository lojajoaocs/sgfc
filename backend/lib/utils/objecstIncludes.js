import f from "session-file-store"

export const objectIncludesUser = {

    metaIndividual: true,
    capacidades: true,
    registrosCaixas: true,
    registrosDespesas: true,
    vendasCorporativasColaboradores: {
        include: {
            vendaCorporativa: true,
            funcao: true,
        }
    },
    pontosExtrasColaboradores: {
        include: {
            pontoExtra: true,
            funcao: true,
        }
    },
    colaboradores: {
        include: {
            loja: true,
            funcao: true,
        }
    }
}

export const objectIncludesFuncao = {
    lojasColaboradores: {
        include: {
            loja: true,
            user: {
                omit: {
                    password: true,
                }
            },
            funcao: true,
        },
    },
    vendasCorporativasColaboradores: {
        include: {
            vendaCorporativa: true,
            user: {
                omit: {
                    password: true,
                }
            },

            funcao: true,
        }
    },
    pontosExtrasColaboradores: {
        include: {
            pontoExtra: true,
            user: {
                omit: {
                    password: true,
                }
            },
            funcao: true,
        }
    }

}

export const objectIncludesLojaFull = {
    colaboradores: {
        include: {
            user: {
                omit: {
                    password: true,
                }
            },
            funcao: true,
        },
    },
    vendasCorporativas: {
        include: {
            vendasCorporativasColaboradores: {
                include: {
                    user: {
                        omit: {
                            password: true,
                        }
                    },
                    funcao: true,
                },
            },
            loja: true,
        }
    },
    pontosExtras: {
        include: {
            colaboradores: {
                include: {
                    user: {
                        omit: {
                            password: true,
                        }
                    },
                    funcao: true,
                },
            }
        }
    },
    registrosCaixas: {
        include: {
            usuario: {
                omit: {
                    password: true,
                }
            },
        }
    },
    registrosDespesas: {
        include: {
            usuario: {
                omit: {
                    password: true,
                }
            }
        }
    },
    lojaCampanhas: {
        include: {
            campanha: true,
            metas: {
                include: {
                    metasIndividuais: {
                        include: {
                            colaborador: {
                                omit: {
                                    password: true,
                                }
                            },
                        }
                    }
                }
            }
        }
    },
}

export const objectIncludesLoja = {
    colaboradores: {
        include: {
            user: {
                omit: {
                    password: true,
                }
            },
            funcao: true,
        },
    },
    vendasCorporativas: {
        include: {
            vendasCorporativasColaboradores: {
                include: {
                    user: {
                        omit: {
                            password: true,
                        },
                    },
                    funcao: true,
                },
            },
        }
    },
    pontosExtras: {
        include: {
            colaboradores: {
                include: {
                    user: {
                        omit: {
                            password: true,
                        }
                    },
                    funcao: true,
                },
            }
        }
    },
    registrosCaixas: {
        include: {
            usuario: {
                omit: {
                    password: true,
                },
            }
        }
    },
    registrosDespesas: {
        include: {
            usuario: {
                omit: {
                    password: true,
                }
            },
        }
    },
    lojaCampanhas: {
        include: {
            campanha: true,
            metas: {
                include: {
                    metasIndividuais: {
                        include: {
                            colaborador: {
                                omit: {
                                    password: true,
                                }
                            },
                        }
                    }
                }
            }
        }
    },

}
