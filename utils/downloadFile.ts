export async function downloadFile(url: string, filenameFallback: string): Promise<void> {
    console.log('Iniciando fetch para:', url);

    let response: Response;
    try {
        response = await fetch(url, { method: 'GET' });
    } catch (fetchError: any) {
        console.error('Erro de rede ao executar fetch:', fetchError);
        throw new Error(`Falha na conexão com o servidor: ${fetchError?.message || 'Erro desconhecido'}`);
    }

    if (!response.ok) {
        throw new Error(`Falha no download: ${response.status}`);
    }

    const contentDisposition =
        response.headers.get('content-disposition') || response.headers.get('Content-Disposition');

    let filename = filenameFallback;
    if (contentDisposition) {
        const match = contentDisposition.match(/filename\*?="?([^";]+)"?/i);
        if (match?.[1]) filename = match[1];
    }

    const blob = await response.blob();
    const downloadUrl = window.URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(downloadUrl);
    }, 100);
}
