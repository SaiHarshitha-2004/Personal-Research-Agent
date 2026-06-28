//app/page.tsx
"use client";

export default function Home() {

  const handleSummarize = async () => {
    console.log("Funtion started")
    const inputElement = document.querySelector("input");
    if (inputElement) {
      const query = inputElement.value;
      console.log("Input value:", query);
      const response = await fetch("http://localhost:5000/api/summarize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query }),
      });

      if (response.ok) {
        const data = await response.json();
        console.log(data.summary);
      } else {
        console.error("Error summarizing text");
      }
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen py-2">
      <input
        type="text"
        placeholder="Enter text to summarize"
        className="border p-2 w-1/2"
      />
      <button onClick={handleSummarize} className="bg-blue-500 cursor-pointer text-white p-2 rounded mt-2">
        Summarize
      </button>
    </div>
  );
}
