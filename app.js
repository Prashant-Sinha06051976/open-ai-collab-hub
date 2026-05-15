const apiInput = document.getElementById("apiKey");
const saveKeyBtn = document.getElementById("saveKey");
const runBtn = document.getElementById("runBtn");
const resultsDiv = document.getElementById("results");

apiInput.value = localStorage.getItem("openrouter_api_key") || "";

saveKeyBtn.addEventListener("click", () => {
  localStorage.setItem("openrouter_api_key", apiInput.value.trim());
  alert("API Key Saved");
});

async function callModel(model, prompt) {
  const apiKey = localStorage.getItem("openrouter_api_key");

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "user",
          content: prompt
        }
      ]
    })
  });

  const data = await response.json();

  if (data.error) {
    return `Error: ${data.error.message}`;
  }

  return data.choices?.[0]?.message?.content || "No response";
}

runBtn.addEventListener("click", async () => {
  const prompt = document.getElementById("prompt").value.trim();
  const mode = document.getElementById("mode").value;

  const selectedModels = [...document.querySelectorAll(".models input:checked")]
    .map(cb => cb.value);

  if (!prompt) {
    alert("Please enter a prompt.");
    return;
  }

  if (!selectedModels.length) {
    alert("Please select at least one model.");
    return;
  }

  resultsDiv.innerHTML = '<div class="loading">AI models are thinking...</div>';

  try {
    if (mode === "parallel") {
      const responses = await Promise.all(
        selectedModels.map(async model => ({
          model,
          reply: await callModel(model, prompt)
        }))
      );

      resultsDiv.innerHTML = "";

      responses.forEach(item => {
        const card = document.createElement("div");
        card.className = "result-card";
        card.innerHTML = `
          <h3>${item.model}</h3>
          <p>${item.reply}</p>
        `;
        resultsDiv.appendChild(card);
      });

    } else {
      let debatePrompt = prompt;
      resultsDiv.innerHTML = "";

      for (const model of selectedModels) {
        const reply = await callModel(model, debatePrompt);

        const card = document.createElement("div");
        card.className = "result-card";
        card.innerHTML = `
          <h3>${model}</h3>
          <p>${reply}</p>
        `;
        resultsDiv.appendChild(card);

        debatePrompt += `\n\nPrevious AI response from ${model}: ${reply}\nRespond to it intelligently.`;
      }
    }
  } catch (error) {
    resultsDiv.innerHTML = `
      <div class="result-card">
        <h3>Error</h3>
        <p>${error.message}</p>
      </div>
    `;
  }
});
