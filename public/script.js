document.addEventListener('DOMContentLoaded', function() {
    const chatMessages = document.getElementById('chatMessages');
    const messageInput = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendBtn');
    const startChatBtn = document.getElementById('startChatBtn');
    const newChatBtn = document.getElementById('newChatBtn');
    const statusIndicator = document.getElementById('statusIndicator');
    const statusText = document.getElementById('statusText');
    const loadingOverlay = document.getElementById('loadingOverlay');
    const resultsSection = document.getElementById('resultsSection');

    let currentSessionId = null;
    let isWaitingForResponse = false;

    // Event listeners
    startChatBtn.addEventListener('click', startConversation);
    newChatBtn.addEventListener('click', startNewConversation);
    sendBtn.addEventListener('click', sendMessage);
    messageInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    async function startConversation() {
        try {
            updateStatus('connecting', 'Starting conversation...');
            startChatBtn.disabled = true;

            const response = await fetch('/api/chat/start', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ customerId: 'user-' + Date.now() })
            });

            if (!response.ok) {
                throw new Error('Failed to start conversation');
            }

            const data = await response.json();
            currentSessionId = data.sessionId;

            // Clear welcome message and show first bot message
            chatMessages.innerHTML = '';
            addMessage('bot', data.message);

            // Enable chat input
            enableChatInput();
            updateStatus('connected', 'Connected');

        } catch (error) {
            console.error('Error starting conversation:', error);
            updateStatus('error', 'Connection failed');
            alert('Failed to start conversation. Please try again.');
            startChatBtn.disabled = false;
        }
    }

    async function startNewConversation() {
        if (currentSessionId) {
            await endConversation();
        }
        
        // Reset UI
        chatMessages.innerHTML = `
            <div class="welcome-message">
                <div class="bot-avatar">
                    <i class="fas fa-robot"></i>
                </div>
                <div class="message-content">
                    <h3>Welcome to AI Risk Profiling!</h3>
                    <p>I'm here to help you find the perfect microinsurance coverage for your needs. I'll ask you some questions about yourself and your family to provide personalized recommendations.</p>
                    <p>Click "Start Conversation" below to begin!</p>
                </div>
            </div>
        `;
        
        disableChatInput();
        updateStatus('ready', 'Ready to chat');
        resultsSection.style.display = 'none';
        startChatBtn.disabled = false;
    }

    async function sendMessage() {
        const message = messageInput.value.trim();
        if (!message || isWaitingForResponse || !currentSessionId) return;

        // Add user message to chat
        addMessage('user', message);
        messageInput.value = '';
        
        // Show typing indicator
        showTypingIndicator();
        isWaitingForResponse = true;
        sendBtn.disabled = true;
        messageInput.disabled = true;

        try {
            const response = await fetch('/api/chat/message', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    sessionId: currentSessionId,
                    message: message
                })
            });

            if (!response.ok) {
                throw new Error('Failed to send message');
            }

            const data = await response.json();
            
            // Remove typing indicator
            hideTypingIndicator();
            
            // Add bot response
            addMessage('bot', data.message);

            // Check if conversation is complete
            if (data.isComplete && data.customerData) {
                await handleConversationComplete(data.customerData);
            }

        } catch (error) {
            console.error('Error sending message:', error);
            hideTypingIndicator();
            addMessage('bot', "I apologize, but I'm having some technical difficulties. Could you please try again?");
        } finally {
            isWaitingForResponse = false;
            sendBtn.disabled = false;
            messageInput.disabled = false;
            messageInput.focus();
        }
    }

    async function handleConversationComplete(customerData) {
        addMessage('bot', "Thank you for providing all that information! Let me analyze your risk profile and find the best insurance recommendations for you. This will just take a moment...");
        
        try {
            // Show loading overlay
            loadingOverlay.style.display = 'flex';
            
            // Assess risk
            const riskResponse = await fetch('/api/assess-risk', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(customerData)
            });
            
            if (!riskResponse.ok) {
                throw new Error('Risk assessment failed');
            }
            
            const riskData = await riskResponse.json();
            
            // Get recommendations
            const recommendationsResponse = await fetch('/api/get-recommendations', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    customerData: customerData,
                    riskProfile: riskData.riskProfile
                })
            });
            
            if (!recommendationsResponse.ok) {
                throw new Error('Recommendations failed');
            }
            
            const recommendationsData = await recommendationsResponse.json();
            
            // Display results
            displayResults(riskData, recommendationsData);
            
            // Add final bot message
            const eligibleCount = recommendationsData.recommendations.filter(rec => rec.eligible).length;
            addMessage('bot', `Perfect! I've completed your risk assessment. Your overall risk level is ${riskData.riskCategory.replace('_', ' ')} with a score of ${riskData.overallScore}/100. I found ${eligibleCount} insurance product${eligibleCount !== 1 ? 's' : ''} that match your profile. You can see the detailed results below!`);
            
        } catch (error) {
            console.error('Error processing results:', error);
            addMessage('bot', "I apologize, but there was an error processing your risk assessment. Please try starting a new conversation.");
        } finally {
            loadingOverlay.style.display = 'none';
        }
    }

    async function endConversation() {
        if (!currentSessionId) return;

        try {
            await fetch('/api/chat/end', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ sessionId: currentSessionId })
            });
        } catch (error) {
            console.error('Error ending conversation:', error);
        }

        currentSessionId = null;
    }

    function addMessage(sender, content) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}`;
        
        const avatar = document.createElement('div');
        avatar.className = sender === 'bot' ? 'bot-avatar' : 'user-avatar';
        avatar.innerHTML = sender === 'bot' ? '<i class="fas fa-robot"></i>' : '<i class="fas fa-user"></i>';
        
        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';
        messageContent.textContent = content;
        
        const messageTime = document.createElement('div');
        messageTime.className = 'message-time';
        messageTime.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        messageContent.appendChild(messageTime);
        messageDiv.appendChild(avatar);
        messageDiv.appendChild(messageContent);
        
        chatMessages.appendChild(messageDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function showTypingIndicator() {
        const typingDiv = document.createElement('div');
        typingDiv.className = 'typing-indicator';
        typingDiv.id = 'typingIndicator';
        
        const avatar = document.createElement('div');
        avatar.className = 'bot-avatar';
        avatar.innerHTML = '<i class="fas fa-robot"></i>';
        
        const typingContent = document.createElement('div');
        typingContent.className = 'typing-content';
        typingContent.innerHTML = `
            <div class="typing-dots">
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
            </div>
            <span>AI is typing...</span>
        `;
        
        typingDiv.appendChild(avatar);
        typingDiv.appendChild(typingContent);
        
        chatMessages.appendChild(typingDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function hideTypingIndicator() {
        const typingIndicator = document.getElementById('typingIndicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }

    function enableChatInput() {
        document.body.classList.add('chat-active');
        messageInput.disabled = false;
        sendBtn.disabled = false;
        messageInput.focus();
    }

    function disableChatInput() {
        document.body.classList.remove('chat-active');
        messageInput.disabled = true;
        sendBtn.disabled = true;
        messageInput.value = '';
    }

    function updateStatus(status, text) {
        statusIndicator.className = `status-indicator ${status}`;
        statusText.textContent = text;
    }

    function displayResults(riskData, recommendationsData) {
        // Display risk profile
        displayRiskProfile(riskData);
        
        // Display recommendations
        displayRecommendations(recommendationsData.recommendations);
        
        // Show results section
        resultsSection.style.display = 'block';
        
        // Scroll to results
        setTimeout(() => {
            resultsSection.scrollIntoView({ behavior: 'smooth' });
        }, 500);
    }

    function displayRiskProfile(riskData) {
        const riskProfileDiv = document.getElementById('riskProfile');
        
        const riskCategoryClass = riskData.riskCategory.replace('_', '-');
        
        riskProfileDiv.innerHTML = `
            <div class="risk-summary">
                <div class="risk-card">
                    <h3>Overall Risk Score</h3>
                    <div class="risk-score ${riskCategoryClass}">${riskData.overallScore}</div>
                    <div class="risk-category ${riskCategoryClass}">${riskData.riskCategory.replace('_', ' ')}</div>
                </div>
                <div class="risk-card">
                    <h3>Confidence Level</h3>
                    <div class="risk-score">${riskData.confidence}%</div>
                    <div class="risk-category">Assessment Quality</div>
                </div>
            </div>
            
            <div class="risk-dimensions">
                <div class="dimension-card">
                    <h4><i class="fas fa-heartbeat"></i> Health Risk</h4>
                    <div class="dimension-score">${riskData.riskProfile.riskDimensions.health.score}/100</div>
                </div>
                <div class="dimension-card">
                    <h4><i class="fas fa-money-bill-wave"></i> Financial Risk</h4>
                    <div class="dimension-score">${riskData.riskProfile.riskDimensions.financial.score}/100</div>
                </div>
                <div class="dimension-card">
                    <h4><i class="fas fa-globe"></i> Environmental Risk</h4>
                    <div class="dimension-score">${riskData.riskProfile.riskDimensions.environmental.score}/100</div>
                </div>
                <div class="dimension-card">
                    <h4><i class="fas fa-briefcase"></i> Occupational Risk</h4>
                    <div class="dimension-score">${riskData.riskProfile.riskDimensions.occupational.score}/100</div>
                </div>
            </div>
            
            ${riskData.recommendations.length > 0 ? `
                <div class="risk-recommendations">
                    <h4>Risk Assessment Recommendations:</h4>
                    <ul>
                        ${riskData.recommendations.map(rec => `<li>${rec}</li>`).join('')}
                    </ul>
                </div>
            ` : ''}
        `;
    }

    function displayRecommendations(recommendations) {
        const recommendationsDiv = document.getElementById('recommendations');
        
        if (recommendations.length === 0) {
            recommendationsDiv.innerHTML = `
                <div class="section-header">
                    <h3>No Recommendations Available</h3>
                    <p>We couldn't find suitable insurance products for your profile at this time.</p>
                </div>
            `;
            return;
        }

        const eligibleCount = recommendations.filter(rec => rec.eligible).length;
        
        recommendationsDiv.innerHTML = `
            <div class="section-header">
                <h3><i class="fas fa-shield-alt"></i> Insurance Recommendations</h3>
                <p>Found ${eligibleCount} eligible product${eligibleCount !== 1 ? 's' : ''} out of ${recommendations.length} available</p>
            </div>
            
            <div class="recommendations-list">
                ${recommendations.map(rec => createRecommendationCard(rec)).join('')}
            </div>
        `;
    }

    function createRecommendationCard(recommendation) {
        const { product, eligible } = recommendation;
        
        if (!eligible) {
            return `
                <div class="recommendation-card not-eligible">
                    <div class="recommendation-header">
                        <div class="recommendation-title">
                            <h3>${product.name}</h3>
                            <div class="provider">${product.provider}</div>
                            <div class="category">${product.category}</div>
                        </div>
                        <div class="recommendation-stats">
                            <div class="stat">
                                <div class="stat-value">❌</div>
                                <div class="stat-label">Not Eligible</div>
                            </div>
                        </div>
                    </div>
                    
                    <p class="description">${product.description}</p>
                    
                    <div class="not-eligible-reasons">
                        <h4>Reasons for Ineligibility:</h4>
                        <ul>
                            ${recommendation.reasons.map(reason => `<li>${reason}</li>`).join('')}
                        </ul>
                    </div>
                </div>
            `;
        }

        const { premium, suitability, explanation } = recommendation;
        
        return `
            <div class="recommendation-card eligible">
                <div class="recommendation-header">
                    <div class="recommendation-title">
                        <h3>${product.name}</h3>
                        <div class="provider">${product.provider}</div>
                        <div class="category">${product.category}</div>
                    </div>
                    <div class="recommendation-stats">
                        <div class="stat">
                            <div class="stat-value">${suitability}</div>
                            <div class="stat-label">Suitability</div>
                        </div>
                        <div class="stat">
                            <div class="stat-value">✅</div>
                            <div class="stat-label">Eligible</div>
                        </div>
                    </div>
                </div>
                
                <p class="description">${product.description}</p>
                
                <div class="premium-info">
                    <div class="premium-amount">${premium.currency} ${premium.monthlyPremium.toLocaleString()}/month</div>
                    <div class="premium-details">
                        Base premium: ${premium.currency} ${premium.basePremium.toLocaleString()}
                        ${premium.appliedMultipliers.length > 0 ? 
                            `<br>Applied multipliers: ${premium.appliedMultipliers.map(m => m.condition).join(', ')}` : ''}
                        ${premium.appliedDiscounts.length > 0 ? 
                            `<br>Applied discounts: ${premium.appliedDiscounts.map(d => `${d.condition} (${d.value}% off)`).join(', ')}` : ''}
                    </div>
                </div>
                
                <div class="explanation">
                    <strong>Why this product is recommended:</strong><br>
                    ${explanation}
                </div>
                
                <div class="coverage-details">
                    <h4>Coverage Details:</h4>
                    <ul>
                        <li><strong>Coverage Amount:</strong> ${premium.currency} ${product.coverage.coverageAmount.toLocaleString()}</li>
                        <li><strong>Deductible:</strong> ${premium.currency} ${product.coverage.deductible.toLocaleString()}</li>
                        <li><strong>Coverage Types:</strong> ${product.coverage.coverageTypes.join(', ')}</li>
                        <li><strong>Claims Process:</strong> ${product.features.claimProcess}</li>
                        <li><strong>Waiting Period:</strong> ${product.features.waitingPeriod} days</li>
                    </ul>
                </div>
            </div>
        `;
    }
});