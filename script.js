// DOM Elements
const loginSection = document.getElementById('login-section');
const mainSection = document.getElementById('main-section');
const loginForm = document.getElementById('login-form');
const logoutBtn = document.getElementById('logout-btn');

// Diet Elements
const dietForm = document.getElementById('diet-form');
const dietResultSection = document.getElementById('diet-result-section');
const dietContent = document.getElementById('diet-content');
const dietLoader = document.getElementById('diet-loader');

// Nutrition Elements
const nutritionForm = document.getElementById('nutrition-form');
const nutritionContent = document.getElementById('nutrition-content');
const nutritionLoader = document.getElementById('nutrition-loader');

// Toast Element
const toastElement = document.getElementById('toast');

/**
 * Toast Notification function
 */
function showToast(message, isError = false) {
    toastElement.textContent = message;
    toastElement.className = `toast ${isError ? 'error' : ''}`;

    // Auto hide
    setTimeout(() => {
        toastElement.classList.add('fade-out');
        setTimeout(() => {
            toastElement.classList.add('hidden');
        }, 300);
    }, 3000);
}

/**
 * Authentication Management
 */
function checkAuth() {
    const isLoggedIn = localStorage.getItem('isLoggedIn');
    if (isLoggedIn === 'true') {
        loginSection.classList.add('hidden');
        mainSection.classList.remove('hidden');
    } else {
        loginSection.classList.remove('hidden');
        mainSection.classList.add('hidden');
    }
}

loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    if (email && password) {
        localStorage.setItem('isLoggedIn', 'true');
        checkAuth();
        showToast('Login successful!');
    }
});

logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('isLoggedIn');
    checkAuth();
    showToast('Logged out successfully.');
});

/**
 * Gemini API Helper Function via Netlify Serverless Backend
 */
async function callGeminiAPI(promptText, base64Image = null, mimeType = null) {
    try {
        const parts = [{ text: promptText }];
        if (base64Image && mimeType) {
            parts.push({
                inlineData: {
                    mimeType: mimeType,
                    data: base64Image
                }
            });
        }

        // The URL is now the local path to the Netlify serverless proxy
        const response = await fetch('/.netlify/functions/gemini', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: parts
                }],
                generationConfig: {
                    temperature: 0.7,
                }
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error?.message || 'Failed to generate response from Proxy.');
        }

        const data = await response.json();
        return data.candidates[0].content.parts[0].text;
    } catch (error) {
        console.error("Gemini API Error:", error);
        throw error;
    }
}

/**
 * Diet Recommendation Handler
 */
dietForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const age = document.getElementById('age').value;
    const gender = document.getElementById('gender').value;
    const height = document.getElementById('height').value;
    const weight = document.getElementById('weight').value;
    const conditions = document.getElementById('conditions').value;
    const goal = document.getElementById('goal').value;

    const prompt = `
        Act as an expert AI nutritionist. 
        Suggest a personalized diet plan for the following profile:
        - Age: ${age}
        - Gender: ${gender}
        - Height: ${height} cm
        - Weight: ${weight} kg
        - Health Conditions: ${conditions}
        - Goal: ${goal}
        
        Please provide the following sections cleanly formatted with markdown:
        1. Daily calorie needs
        2. Personalized diet plan (3 meals and 2 snacks)
        3. Recommended foods to eat
        4. Foods to avoid
    `;

    // UI State Update
    dietContent.classList.add('hidden');
    dietLoader.classList.remove('hidden');

    try {
        const responseText = await callGeminiAPI(prompt);
        dietLoader.classList.add('hidden');
        dietContent.classList.remove('hidden');
        dietContent.classList.remove('placeholder-state');

        // Parse markdown using marked.js
        dietContent.innerHTML = marked.parse(responseText);
        showToast("Diet plan generated!");

    } catch (error) {
        console.error(error);
        dietLoader.classList.add('hidden');
        dietContent.classList.remove('hidden');
        showToast("Error: " + error.message, true);
        alert("API Error: " + error.message);
    }
});

/**
 * Convert File to Base64
 */
function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = error => reject(error);
    });
}

/**
 * Nutrition Analysis Handler
 */
nutritionForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const foodInput = document.getElementById('food-input').value;
    const foodImageInput = document.getElementById('food-image-input');

    let foodContext = foodInput ? `description: "${foodInput}"` : "the provided image";

    const prompt = `
        Act as an AI Food Analyzer. 
        I am providing you a food item via ${foodContext}.
        
        Please provide the following sections freshly formatted with markdown:
        1. **Nutrition Breakdown**: Provide an estimate of Calories, Protein (g), Carbs (g), and Fats (g).
        2. **Cooking Detection**: Analyze if the food has typical cooking mistakes. (e.g., "Food may be overcooked", "Looks perfectly cooked", or "Too blurry to tell").
        3. **Diet Suggestion based on food**: Briefly suggest what this is good for (e.g., post-workout, cheat meal).
    `;

    // UI State Update
    nutritionContent.classList.add('hidden');
    nutritionLoader.classList.remove('hidden');

    try {
        let base64Image = null;
        let mimeType = null;

        if (foodImageInput && foodImageInput.files.length > 0) {
            const file = foodImageInput.files[0];
            mimeType = file.type;
            base64Image = await fileToBase64(file);
        }

        const responseText = await callGeminiAPI(prompt, base64Image, mimeType);
        nutritionLoader.classList.add('hidden');
        nutritionContent.classList.remove('hidden');
        nutritionContent.classList.remove('placeholder-state');

        // Parse markdown using marked.js
        nutritionContent.innerHTML = marked.parse(responseText);
        showToast("Nutrition analyzed!");

    } catch (error) {
        console.error(error);
        nutritionLoader.classList.add('hidden');
        nutritionContent.classList.remove('hidden');
        showToast("Error: " + error.message, true);
        alert("API Error: " + error.message);
    }
});

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
});
