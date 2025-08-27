import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { instance } from '../services/axios';
import { formatCurrency } from '../utils/formattDateCurrency';

/**
 * Hook for meta verification functionality
 */
export const useVerificationMeta = (refetchCallback) => {
    const [isVerifying, setIsVerifying] = useState(false);

    // Mutation to verify meta valor_realizado
    const verifyMetaMutation = useMutation({
        mutationFn: async (metaId) => {
            const response = await instance.post(`/meta/verify-valor-realizado/${metaId}`);
            return response.data;
        },
        onSuccess: (data) => {
            const { calculatedValue, currentValue, hasDiscrepancy } = data;
            
            if (hasDiscrepancy) {
                // Show confirmation toast with options
                toast.warn(
                    <div className="space-y-3">
                        <div className="font-medium text-sm">Divergência Encontrada!</div>
                        
                        <div className="text-xs space-y-1">
                            <div className="flex justify-between">
                                <span>Valor no banco:</span>
                                <span className="font-bold text-error">R$ {formatCurrency(currentValue / 100)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>Valor calculado:</span>
                                <span className="font-bold text-success">R$ {formatCurrency(calculatedValue / 100)}</span>
                            </div>
                        </div>
                        
                        <div className="flex flex-col gap-1">
                            <button
                                className="btn btn-xs btn-success"
                                onClick={() => {
                                    toast.dismiss();
                                    handleAutoAdjust(data.metaId, calculatedValue);
                                }}
                            >
                                Ajustar Automático
                            </button>
                            <button
                                className="btn btn-xs btn-outline"
                                onClick={() => toast.dismiss()}
                            >
                                Ajustar Manual
                            </button>
                            <button
                                className="btn btn-xs btn-ghost"
                                onClick={() => toast.dismiss()}
                            >
                                Cancelar
                            </button>
                        </div>
                    </div>,
                    {
                        position: "top-center",
                        autoClose: false,
                        closeButton: false,
                        closeOnClick: false,
                        draggable: false
                    }
                );
            } else {
                toast.success('✅ Valor realizado está correto!');
            }
        },
        onError: (error) => {
            console.error('Error verifying meta:', error);
            toast.error('Erro ao verificar valor realizado da meta');
        },
        onSettled: () => {
            setIsVerifying(false);
        }
    });

    // Mutation to auto-adjust meta valor_realizado
    const autoAdjustMutation = useMutation({
        mutationFn: async ({ metaId, newValue }) => {
            const response = await instance.post(`/meta/auto-adjust-valor-realizado/${metaId}`, {
                valor_realizado: newValue
            });
            return response.data;
        },
        onSuccess: () => {
            toast.success('✅ Valor realizado ajustado automaticamente!');
            // Trigger table refresh
            if (refetchCallback) {
                refetchCallback();
            }
        },
        onError: (error) => {
            console.error('Error auto-adjusting meta:', error);
            toast.error('Erro ao ajustar valor realizado automaticamente');
        }
    });

    const handleAutoAdjust = async (metaId, newValue) => {
        try {
            await autoAdjustMutation.mutateAsync({ metaId, newValue });
        } catch (error) {
            // Error already handled in onError
        }
    };

    const verifyMeta = async (metaId) => {
        setIsVerifying(true);
        try {
            await verifyMetaMutation.mutateAsync(metaId);
        } catch (error) {
            // Error already handled in onError
        }
    };

    return {
        verifyMeta,
        isVerifying: isVerifying || verifyMetaMutation.isPending || autoAdjustMutation.isPending,
        error: verifyMetaMutation.error
    };
};
