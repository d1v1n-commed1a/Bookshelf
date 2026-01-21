export async function requestNewBook(book) {
    await new Promise((resolve) => setTimeout(resolve, 3000));

    return {
        ...book,
        coverType: "text",
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`
    };
}  
