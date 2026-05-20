var TokenManager = (function() {
    function TokenManager() {
        this.storageKey = 'aiFormFiller_config';
    }

    TokenManager.prototype.saveConfig = function(config, callback) {
        var self = this;
        this.encryptConfig(config, function(err, encrypted) {
            if (err) {
                callback(false);
                return;
            }
            var data = {};
            data[self.storageKey] = encrypted;
            chrome.storage.local.set(data, function() {
                if (chrome.runtime.lastError) {
                    callback(false);
                    return;
                }
                callback(true);
            });
        });
    };

    TokenManager.prototype.loadConfig = function(callback) {
        var self = this;
        chrome.storage.local.get(this.storageKey, function(result) {
            if (chrome.runtime.lastError) {
                callback(null);
                return;
            }
            if (!result || !result[self.storageKey]) {
                callback(null);
                return;
            }
            self.decryptConfig(result[self.storageKey], function(err, config) {
                if (err) {
                    callback(null);
                    return;
                }
                callback(config);
            });
        });
    };

    TokenManager.prototype.clearConfig = function(callback) {
        chrome.storage.local.remove(this.storageKey, function() {
            if (chrome.runtime.lastError) {
                callback(false);
                return;
            }
            callback(true);
        });
    };

    TokenManager.prototype.encryptConfig = function(config, callback) {
        try {
            var encoder = new TextEncoder();
            var data = encoder.encode(JSON.stringify(config));

            crypto.subtle.generateKey(
                { name: 'AES-GCM', length: 256 },
                true,
                ['encrypt', 'decrypt']
            ).then(function(key) {
                var iv = crypto.getRandomValues(new Uint8Array(12));
                return crypto.subtle.encrypt(
                    { name: 'AES-GCM', iv: iv },
                    key,
                    data
                ).then(function(encrypted) {
                    return crypto.subtle.exportKey('raw', key).then(function(exportedKey) {
                        var combined = new Uint8Array(iv.length + exportedKey.byteLength + encrypted.byteLength);
                        combined.set(iv, 0);
                        combined.set(new Uint8Array(exportedKey), iv.length);
                        combined.set(new Uint8Array(encrypted), iv.length + exportedKey.byteLength);

                        var binary = '';
                        for (var i = 0; i < combined.length; i++) {
                            binary += String.fromCharCode(combined[i]);
                        }
                        callback(null, btoa(binary));
                    });
                });
            }).catch(function(err) {
                callback(err);
            });
        } catch (e) {
            callback(e);
        }
    };

    TokenManager.prototype.decryptConfig = function(encryptedData, callback) {
        try {
            var binary = atob(encryptedData);
            var combined = new Uint8Array(binary.length);
            for (var i = 0; i < binary.length; i++) {
                combined[i] = binary.charCodeAt(i);
            }

            var iv = combined.slice(0, 12);
            var exportedKey = combined.slice(12, 12 + 32);
            var encrypted = combined.slice(12 + 32);

            crypto.subtle.importKey(
                'raw',
                exportedKey,
                { name: 'AES-GCM', length: 256 },
                false,
                ['decrypt']
            ).then(function(key) {
                return crypto.subtle.decrypt(
                    { name: 'AES-GCM', iv: iv },
                    key,
                    encrypted
                );
            }).then(function(decrypted) {
                var decoder = new TextDecoder();
                callback(null, JSON.parse(decoder.decode(decrypted)));
            }).catch(function(err) {
                callback(err);
            });
        } catch (e) {
            callback(e);
        }
    };

    return TokenManager;
})();

var HistoryManager = (function() {
    function HistoryManager() {
        this.storageKey = 'aiFormFiller_history';
        this.maxHistory = 10;
    }

    HistoryManager.prototype.saveHistory = function(type, results, originalInput, callback) {
        var self = this;
        this.loadHistory(function(history) {
            var entry = {
                id: Date.now(),
                type: type,
                results: results,
                originalInput: originalInput,
                timestamp: new Date().toISOString()
            };

            history.unshift(entry);

            if (history.length > self.maxHistory) {
                history.pop();
            }

            var data = {};
            data[self.storageKey] = history;
            chrome.storage.local.set(data, function() {
                if (chrome.runtime.lastError) {
                    callback(false);
                    return;
                }
                callback(true);
            });
        });
    };

    HistoryManager.prototype.loadHistory = function(callback) {
        var self = this;
        chrome.storage.local.get(this.storageKey, function(result) {
            if (chrome.runtime.lastError) {
                callback([]);
                return;
            }
            callback((result && result[self.storageKey]) || []);
        });
    };

    HistoryManager.prototype.clearHistory = function(callback) {
        chrome.storage.local.remove(this.storageKey, function() {
            if (chrome.runtime.lastError) {
                callback(false);
                return;
            }
            callback(true);
        });
    };

    HistoryManager.prototype.deleteHistoryItem = function(id, callback) {
        var self = this;
        this.loadHistory(function(history) {
            var filtered = [];
            for (var i = 0; i < history.length; i++) {
                if (history[i].id !== id) {
                    filtered.push(history[i]);
                }
            }
            var data = {};
            data[self.storageKey] = filtered;
            chrome.storage.local.set(data, function() {
                if (chrome.runtime.lastError) {
                    callback(false);
                    return;
                }
                callback(true);
            });
        });
    };

    return HistoryManager;
})();

var BaseAIAdapter = (function() {
    function BaseAIAdapter(apiKey) {
        this.apiKey = apiKey;
    }

    BaseAIAdapter.prototype.encodeImageToBase64 = function(imageDataUrl) {
        var parts = imageDataUrl.split(',');
        return parts.length > 1 ? parts[1] : '';
    };

    return BaseAIAdapter;
})();

var OpenAIAdapter = (function() {
    function OpenAIAdapter(apiKey) {
        BaseAIAdapter.call(this, apiKey);
        this.apiUrl = 'https://api.openai.com/v1';
    }

    OpenAIAdapter.prototype = Object.create(BaseAIAdapter.prototype);
    OpenAIAdapter.prototype.constructor = OpenAIAdapter;

    OpenAIAdapter.prototype.recognizeImage = function(imageDataArray, callback) {
        var self = this;
        var contentItems = [
            {
                type: 'text',
                text: 'Extract all text and information from the provided image(s). IMPORTANT: Keep all field labels (label) in the ORIGINAL language as they appear in the image - do NOT translate them. For example, if the image shows "姓名", use "姓名" as label, NOT "name". Focus on identifying: names, phone numbers, email addresses, dates, addresses, ID numbers, amounts, and any other structured information. Format the output as a structured JSON array with objects: label (field name in original language), value (extracted value), confidence (0-1).'
            }
        ];

        for (var i = 0; i < imageDataArray.length; i++) {
            contentItems.push({
                type: 'image_url',
                image_url: {
                    url: imageDataArray[i],
                    detail: 'high'
                }
            });
        }

        var messages = [{ role: 'user', content: contentItems }];

        fetch(this.apiUrl + '/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + this.apiKey
            },
            body: JSON.stringify({
                model: 'gpt-4o',
                messages: messages,
                max_tokens: 4096
            })
        }).then(function(response) {
            if (!response.ok) {
                return response.json().then(function(error) {
                    throw new Error((error.error && error.error.message) || 'API request failed');
                });
            }
            return response.json();
        }).then(function(data) {
            var content = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
            callback(null, self.parseAIResponse(content));
        }).catch(function(error) {
            callback(error);
        });
    };

    OpenAIAdapter.prototype.analyzeText = function(text, callback) {
        var self = this;
        var prompt = 'Analyze the following text and extract structured information. IMPORTANT: Keep all field labels (label) in the ORIGINAL language as they appear in the text - do NOT translate them. For example, if the text contains "姓名", use "姓名" as label, NOT "name". Focus on identifying: names, phone numbers, email addresses, dates, addresses, ID numbers, amounts, and any other structured information.\n\nText:\n' + text + '\n\nFormat the output as a structured JSON array with objects: label (field name in original language), value (extracted value), confidence (0-1).';

        fetch(this.apiUrl + '/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + this.apiKey
            },
            body: JSON.stringify({
                model: 'gpt-4',
                messages: [
                    { role: 'user', content: prompt }
                ],
                max_tokens: 2048
            })
        }).then(function(response) {
            if (!response.ok) {
                return response.json().then(function(error) {
                    throw new Error((error.error && error.error.message) || 'API request failed');
                });
            }
            return response.json();
        }).then(function(data) {
            var content = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
            callback(null, self.parseAIResponse(content));
        }).catch(function(error) {
            callback(error);
        });
    };

    OpenAIAdapter.prototype.parseAIResponse = function(content) {
        try {
            var jsonStr = content;
            var jsonMatch = content.match(/```json\n([\s\S]*?)\n```|(\{[\s\S]*\})/);
            if (jsonMatch) {
                jsonStr = jsonMatch[1] || jsonMatch[2];
            }

            var parsed = JSON.parse(jsonStr);

            if (Array.isArray(parsed)) {
                return {
                    fields: parsed.map(function(item) {
                        return {
                            label: item.label || item.field || item.name || 'unknown',
                            value: item.value || '',
                            confidence: item.confidence || 0.9
                        };
                    })
                };
            }

            if (parsed.fields) {
                return {
                    fields: parsed.fields.map(function(item) {
                        return {
                            label: item.label || item.field || 'unknown',
                            value: item.value || '',
                            confidence: item.confidence || 0.9
                        };
                    })
                };
            }

            var fields = [];
            var keys = Object.keys(parsed);
            for (var i = 0; i < keys.length; i++) {
                var key = keys[i];
                var value = parsed[key];
                if (typeof value === 'string' || typeof value === 'number') {
                    fields.push({
                        label: key,
                        value: String(value),
                        confidence: 0.9
                    });
                }
            }

            return { fields: fields };
        } catch (error) {
            return this.extractFieldsFromText(content);
        }
    };

    OpenAIAdapter.prototype.extractFieldsFromText = function(text) {
        var fields = [];
        var lines = text.split('\n');
        for (var i = 0; i < lines.length; i++) {
            var line = lines[i].trim();
            if (!line) continue;
            var match = line.match(/^[\-\*]\s*(.+?):\s*(.+)$/);
            if (match) {
                fields.push({
                    label: match[1].trim(),
                    value: match[2].trim(),
                    confidence: 0.8
                });
            }
        }
        return { fields: fields };
    };

    OpenAIAdapter.prototype.testConnection = function(callback) {
        fetch(this.apiUrl + '/models', {
            headers: {
                'Authorization': 'Bearer ' + this.apiKey
            }
        }).then(function(response) {
            callback(response.ok);
        }).catch(function() {
            callback(false);
        });
    };

    return OpenAIAdapter;
})();

var AnthropicAdapter = (function() {
    function AnthropicAdapter(apiKey) {
        BaseAIAdapter.call(this, apiKey);
        this.apiUrl = 'https://api.anthropic.com/v1';
    }

    AnthropicAdapter.prototype = Object.create(BaseAIAdapter.prototype);
    AnthropicAdapter.prototype.constructor = AnthropicAdapter;

    AnthropicAdapter.prototype.recognizeImage = function(imageDataArray, callback) {
        var self = this;
        var content = [
            {
                type: 'text',
                text: 'Extract all text and information from the provided image(s). IMPORTANT: Keep all field labels (label) in the ORIGINAL language as they appear in the image - do NOT translate them. For example, if the image shows "姓名", use "姓名" as label, NOT "name". Focus on identifying: names, phone numbers, email addresses, dates, addresses, ID numbers, amounts, and any other structured information. Format the output as a structured JSON array with objects: label (field name in original language), value (extracted value), confidence (0-1).'
            }
        ];

        for (var i = 0; i < imageDataArray.length; i++) {
            var imageData = imageDataArray[i];
            content.push({
                type: 'image',
                source: {
                    type: 'base64',
                    media_type: imageData.indexOf('data:image/png') === 0 ? 'image/png' : 'image/jpeg',
                    data: self.encodeImageToBase64(imageData)
                }
            });
        }

        fetch(this.apiUrl + '/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': this.apiKey,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: 'claude-3-opus-20240229',
                max_tokens: 4096,
                messages: [
                    {
                        role: 'user',
                        content: content
                    }
                ]
            })
        }).then(function(response) {
            if (!response.ok) {
                return response.json().then(function(error) {
                    throw new Error((error.error && error.error.message) || 'API request failed');
                });
            }
            return response.json();
        }).then(function(data) {
            var contentText = (data.content && data.content[0] && data.content[0].text) || '';
            callback(null, self.parseAIResponse(contentText));
        }).catch(function(error) {
            callback(error);
        });
    };

    AnthropicAdapter.prototype.analyzeText = function(text, callback) {
        var self = this;
        var prompt = 'Analyze the following text and extract structured information. IMPORTANT: Keep all field labels (label) in the ORIGINAL language as they appear in the text - do NOT translate them. For example, if the text contains "姓名", use "姓名" as label, NOT "name". Focus on identifying: names, phone numbers, email addresses, dates, addresses, ID numbers, amounts, and any other structured information.\n\nText:\n' + text + '\n\nFormat the output as a structured JSON array with objects: label (field name in original language), value (extracted value), confidence (0-1).';

        fetch(this.apiUrl + '/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': this.apiKey,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: 'claude-3-opus-20240229',
                max_tokens: 2048,
                messages: [
                    {
                        role: 'user',
                        content: prompt
                    }
                ]
            })
        }).then(function(response) {
            if (!response.ok) {
                return response.json().then(function(error) {
                    throw new Error((error.error && error.error.message) || 'API request failed');
                });
            }
            return response.json();
        }).then(function(data) {
            var contentText = (data.content && data.content[0] && data.content[0].text) || '';
            callback(null, self.parseAIResponse(contentText));
        }).catch(function(error) {
            callback(error);
        });
    };

    AnthropicAdapter.prototype.parseAIResponse = function(content) {
        try {
            var jsonStr = content;
            var jsonMatch = content.match(/```json\n([\s\S]*?)\n```|(\{[\s\S]*\})/);
            if (jsonMatch) {
                jsonStr = jsonMatch[1] || jsonMatch[2];
            }

            var parsed = JSON.parse(jsonStr);

            if (Array.isArray(parsed)) {
                return {
                    fields: parsed.map(function(item) {
                        return {
                            label: item.label || item.field || item.name || 'unknown',
                            value: item.value || '',
                            confidence: item.confidence || 0.9
                        };
                    })
                };
            }

            if (parsed.fields) {
                return {
                    fields: parsed.fields.map(function(item) {
                        return {
                            label: item.label || item.field || 'unknown',
                            value: item.value || '',
                            confidence: item.confidence || 0.9
                        };
                    })
                };
            }

            var fields = [];
            var keys = Object.keys(parsed);
            for (var i = 0; i < keys.length; i++) {
                var key = keys[i];
                var value = parsed[key];
                if (typeof value === 'string' || typeof value === 'number') {
                    fields.push({
                        label: key,
                        value: String(value),
                        confidence: 0.9
                    });
                }
            }

            return { fields: fields };
        } catch (error) {
            return this.extractFieldsFromText(content);
        }
    };

    AnthropicAdapter.prototype.extractFieldsFromText = function(text) {
        var fields = [];
        var lines = text.split('\n');
        for (var i = 0; i < lines.length; i++) {
            var line = lines[i].trim();
            if (!line) continue;
            var match = line.match(/^[\-\*]\s*(.+?):\s*(.+)$/);
            if (match) {
                fields.push({
                    label: match[1].trim(),
                    value: match[2].trim(),
                    confidence: 0.8
                });
            }
        }
        return { fields: fields };
    };

    AnthropicAdapter.prototype.testConnection = function(callback) {
        fetch(this.apiUrl + '/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': this.apiKey,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: 'claude-3-opus-20240229',
                max_tokens: 1,
                messages: [{ role: 'user', content: 'test' }]
            })
        }).then(function(response) {
            callback(response.ok);
        }).catch(function() {
            callback(false);
        });
    };

    return AnthropicAdapter;
})();

var BaiduAdapter = (function() {
    function BaiduAdapter(apiKey, apiSecret) {
        BaseAIAdapter.call(this, apiKey);
        this.apiSecret = apiSecret;
    }

    BaiduAdapter.prototype = Object.create(BaseAIAdapter.prototype);
    BaiduAdapter.prototype.constructor = BaiduAdapter;

    BaiduAdapter.prototype.getAccessToken = function(callback) {
        var tokenUrl = 'https://aip.baidubce.com/oauth/2.0/token?grant_type=client_credentials&client_id=' + this.apiKey + '&client_secret=' + this.apiSecret;
        fetch(tokenUrl).then(function(response) {
            return response.json();
        }).then(function(data) {
            callback(null, data.access_token);
        }).catch(function(error) {
            callback(error);
        });
    };

    BaiduAdapter.prototype.recognizeImage = function(imageDataArray, callback) {
        var self = this;
        this.getAccessToken(function(err, accessToken) {
            if (err) {
                callback(err);
                return;
            }

            var apiUrl = 'https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxin_vision_detect?access_token=' + accessToken;
            var allResults = [];
            var processed = 0;

            for (var i = 0; i < imageDataArray.length; i++) {
                (function(idx) {
                    fetch(apiUrl, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            image: self.encodeImageToBase64(imageDataArray[idx]),
                            image_type: 'base64'
                        })
                    }).then(function(response) {
                        return response.json();
                    }).then(function(data) {
                        if (data.result) {
                            allResults = allResults.concat(data.result);
                        }
                        processed++;
                        if (processed === imageDataArray.length) {
                            callback(null, self.processBaiduResults(allResults));
                        }
                    }).catch(function(error) {
                        processed++;
                        if (processed === imageDataArray.length) {
                            callback(null, self.processBaiduResults(allResults));
                        }
                    });
                })(i);
            }

            if (imageDataArray.length === 0) {
                callback(null, { fields: [] });
            }
        });
    };

    BaiduAdapter.prototype.processBaiduResults = function(results) {
        var fields = [];
        for (var i = 0; i < results.length; i++) {
            if (results[i].text) {
                var parsed = this.parseText(results[i].text);
                fields = fields.concat(parsed);
            }
        }
        return { fields: fields };
    };

    BaiduAdapter.prototype.parseText = function(text) {
        var fields = [];
        var patterns = {
            phone: /1[3-9]\d{9}/g,
            email: /[\w\.\-]+@[\w\.\-]+\.\w+/g,
            date: /\d{4}[年\-\/]\d{1,2}[月\-\/]\d{1,2}/g,
            id: /\d{17}[\dXx]/g
        };

        var keys = Object.keys(patterns);
        for (var i = 0; i < keys.length; i++) {
            var type = keys[i];
            var pattern = patterns[type];
            var matches = text.match(pattern);
            if (matches) {
                for (var j = 0; j < matches.length; j++) {
                    fields.push({
                        label: type,
                        value: matches[j],
                        confidence: 0.9
                    });
                }
            }
        }
        return fields;
    };

    BaiduAdapter.prototype.analyzeText = function(text, callback) {
        var self = this;
        this.getAccessToken(function(err, accessToken) {
            if (err) {
                callback(err);
                return;
            }
            var apiUrl = 'https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxin_v1_ernie_text/chat?access_token=' + accessToken;
            fetch(apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messages: [
                        {
                            role: 'user',
                            content: 'Extract structured information from the following text: ' + text
                        }
                    ]
                })
            }).then(function(response) {
                return response.json();
            }).then(function(data) {
                callback(null, self.parseAIResponse(data.result || ''));
            }).catch(function(error) {
                callback(error);
            });
        });
    };

    BaiduAdapter.prototype.parseAIResponse = function(content) {
        try {
            var parsed = JSON.parse(content);
            if (Array.isArray(parsed)) {
                return {
                    fields: parsed.map(function(item) {
                        return {
                            label: item.label || 'unknown',
                            value: item.value || '',
                            confidence: item.confidence || 0.9
                        };
                    })
                };
            }
            return { fields: [] };
        } catch (error) {
            return { fields: [] };
        }
    };

    BaiduAdapter.prototype.testConnection = function(callback) {
        this.getAccessToken(function(err) {
            callback(!err);
        });
    };

    return BaiduAdapter;
})();

var TencentAdapter = (function() {
    function TencentAdapter(apiKey, apiSecret) {
        BaseAIAdapter.call(this, apiKey);
        this.apiSecret = apiSecret;
    }

    TencentAdapter.prototype = Object.create(BaseAIAdapter.prototype);
    TencentAdapter.prototype.constructor = TencentAdapter;

    TencentAdapter.prototype.recognizeImage = function(imageDataArray, callback) {
        callback(null, { fields: [] });
    };

    TencentAdapter.prototype.analyzeText = function(text, callback) {
        callback(null, { fields: [] });
    };

    TencentAdapter.prototype.testConnection = function(callback) {
        callback(false);
    };

    return TencentAdapter;
})();

var AlibabaAdapter = (function() {
    function AlibabaAdapter(apiKey, apiSecret) {
        BaseAIAdapter.call(this, apiKey);
        this.apiSecret = apiSecret;
    }

    AlibabaAdapter.prototype = Object.create(BaseAIAdapter.prototype);
    AlibabaAdapter.prototype.constructor = AlibabaAdapter;

    AlibabaAdapter.prototype.recognizeImage = function(imageDataArray, callback) {
        callback(null, { fields: [] });
    };

    AlibabaAdapter.prototype.analyzeText = function(text, callback) {
        callback(null, { fields: [] });
    };

    AlibabaAdapter.prototype.testConnection = function(callback) {
        callback(false);
    };

    return AlibabaAdapter;
})();

var CustomAdapter = (function() {
    function CustomAdapter(apiKey, apiBaseUrl, apiModel) {
        BaseAIAdapter.call(this, apiKey);
        this.apiBaseUrl = apiBaseUrl;
        this.apiModel = apiModel || 'gpt-4';
    }

    CustomAdapter.prototype = Object.create(BaseAIAdapter.prototype);
    CustomAdapter.prototype.constructor = CustomAdapter;

    CustomAdapter.prototype.recognizeImage = function(imageDataArray, callback) {
        var self = this;
        var contentItems = [
            {
                type: 'text',
                text: 'Extract all text and information from the provided image(s). IMPORTANT: Keep all field labels (label) in the ORIGINAL language as they appear in the image - do NOT translate them. For example, if the image shows "姓名", use "姓名" as label, NOT "name". Focus on identifying: names, phone numbers, email addresses, dates, addresses, ID numbers, amounts, and any other structured information. Format the output as a structured JSON array with objects: label (field name in original language), value (extracted value), confidence (0-1).'
            }
        ];

        for (var i = 0; i < imageDataArray.length; i++) {
            contentItems.push({
                type: 'image_url',
                image_url: {
                    url: imageDataArray[i],
                    detail: 'high'
                }
            });
        }

        var messages = [{ role: 'user', content: contentItems }];

        fetch(this.apiBaseUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + this.apiKey
            },
            body: JSON.stringify({
                model: this.apiModel,
                messages: messages,
                max_tokens: 4096
            })
        }).then(function(response) {
            if (!response.ok) {
                return response.json().then(function(error) {
                    throw new Error((error.error && error.error.message) || 'API request failed');
                });
            }
            return response.json();
        }).then(function(data) {
            var content = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
            callback(null, self.parseAIResponse(content));
        }).catch(function(error) {
            callback(error);
        });
    };

    CustomAdapter.prototype.analyzeText = function(text, callback) {
        var self = this;
        var prompt = 'Analyze the following text and extract structured information. IMPORTANT: Keep all field labels (label) in the ORIGINAL language as they appear in the text - do NOT translate them. For example, if the text contains "姓名", use "姓名" as label, NOT "name". Focus on identifying: names, phone numbers, email addresses, dates, addresses, ID numbers, amounts, and any other structured information.\n\nText:\n' + text + '\n\nFormat the output as a structured JSON array with objects: label (field name in original language), value (extracted value), confidence (0-1).';

        fetch(this.apiBaseUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + this.apiKey
            },
            body: JSON.stringify({
                model: this.apiModel,
                messages: [
                    { role: 'user', content: prompt }
                ],
                max_tokens: 2048
            })
        }).then(function(response) {
            if (!response.ok) {
                return response.json().then(function(error) {
                    throw new Error((error.error && error.error.message) || 'API request failed');
                });
            }
            return response.json();
        }).then(function(data) {
            var content = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
            callback(null, self.parseAIResponse(content));
        }).catch(function(error) {
            callback(error);
        });
    };

    CustomAdapter.prototype.parseAIResponse = function(content) {
        try {
            var jsonStr = content;
            var jsonMatch = content.match(/```json\n([\s\S]*?)\n```|(\{[\s\S]*\})/);
            if (jsonMatch) {
                jsonStr = jsonMatch[1] || jsonMatch[2];
            }

            var parsed = JSON.parse(jsonStr);

            if (Array.isArray(parsed)) {
                return {
                    fields: parsed.map(function(item) {
                        return {
                            label: item.label || item.field || item.name || 'unknown',
                            value: item.value || '',
                            confidence: item.confidence || 0.9
                        };
                    })
                };
            }

            if (parsed.fields) {
                return {
                    fields: parsed.fields.map(function(item) {
                        return {
                            label: item.label || item.field || 'unknown',
                            value: item.value || '',
                            confidence: item.confidence || 0.9
                        };
                    })
                };
            }

            var fields = [];
            var keys = Object.keys(parsed);
            for (var i = 0; i < keys.length; i++) {
                var key = keys[i];
                var value = parsed[key];
                if (typeof value === 'string' || typeof value === 'number') {
                    fields.push({
                        label: key,
                        value: String(value),
                        confidence: 0.9
                    });
                }
            }

            return { fields: fields };
        } catch (error) {
            return this.extractFieldsFromText(content);
        }
    };

    CustomAdapter.prototype.extractFieldsFromText = function(text) {
        var fields = [];
        var lines = text.split('\n');
        for (var i = 0; i < lines.length; i++) {
            var line = lines[i].trim();
            if (!line) continue;
            var match = line.match(/^[\-\*]\s*(.+?):\s*(.+)$/);
            if (match) {
                fields.push({
                    label: match[1].trim(),
                    value: match[2].trim(),
                    confidence: 0.8
                });
            }
        }
        return { fields: fields };
    };

    CustomAdapter.prototype.testConnection = function(callback) {
        fetch(this.apiBaseUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + this.apiKey
            },
            body: JSON.stringify({
                model: this.apiModel,
                messages: [{ role: 'user', content: 'test' }],
                max_tokens: 1
            })
        }).then(function(response) {
            callback(response.ok);
        }).catch(function() {
            callback(false);
        });
    };

    return CustomAdapter;
})();

var AIServiceFactory = {
    createAdapter: function(provider, apiKey, apiSecret, apiBaseUrl, apiModel) {
        switch (provider) {
            case 'openai':
                return new OpenAIAdapter(apiKey);
            case 'anthropic':
                return new AnthropicAdapter(apiKey);
            case 'baidu':
                return new BaiduAdapter(apiKey, apiSecret);
            case 'tencent':
                return new TencentAdapter(apiKey, apiSecret);
            case 'alibaba':
                return new AlibabaAdapter(apiKey, apiSecret);
            case 'custom':
                return new CustomAdapter(apiKey, apiBaseUrl, apiModel);
            default:
                return null;
        }
    }
};

var tokenManager = new TokenManager();
var historyManager = new HistoryManager();

chrome.runtime.onMessage.addListener(function(message, sender, sendResponse) {
    switch (message.action) {
        case 'saveConfig': {
            tokenManager.saveConfig(message.config, function(saved) {
                sendResponse({ success: saved });
            });
            return true;
        }
        case 'loadConfig': {
            tokenManager.loadConfig(function(config) {
                sendResponse({ config: config });
            });
            return true;
        }
        case 'testConnection': {
            var adapter = AIServiceFactory.createAdapter(
                message.config.provider,
                message.config.apiKey,
                message.config.apiSecret,
                message.config.apiBaseUrl,
                message.config.apiModel
            );
            if (!adapter) {
                sendResponse({ success: false, error: 'Unsupported AI provider' });
                return true;
            }
            adapter.testConnection(function(connected) {
                sendResponse({ success: connected });
            });
            return true;
        }
        case 'performRecognition': {
            tokenManager.loadConfig(function(aiConfig) {
                if (!aiConfig || !aiConfig.apiKey) {
                    sendResponse({ success: false, error: '请先配置AI服务' });
                    return;
                }

                var aiAdapter = AIServiceFactory.createAdapter(
                    aiConfig.provider,
                    aiConfig.apiKey,
                    aiConfig.apiSecret,
                    aiConfig.apiBaseUrl,
                    aiConfig.apiModel
                );

                if (!aiAdapter) {
                    sendResponse({ success: false, error: '不支持的AI服务商' });
                    return;
                }

                var handleResult = function(err, results) {
                    if (err) {
                        sendResponse({ success: false, error: err.message || '识别服务调用失败' });
                    } else {
                        sendResponse({ success: true, results: results });
                    }
                };

                if (message.type === 'image') {
                    aiAdapter.recognizeImage(message.data, handleResult);
                } else {
                    aiAdapter.analyzeText(message.data, handleResult);
                }
            });
            return true;
        }
        case 'saveHistory': {
            historyManager.saveHistory(message.type, message.results, message.originalInput, function(saved) {
                sendResponse({ success: saved });
            });
            return true;
        }
        case 'loadHistory': {
            historyManager.loadHistory(function(history) {
                sendResponse({ history: history });
            });
            return true;
        }
        case 'deleteHistoryItem': {
            historyManager.deleteHistoryItem(message.id, function(deleted) {
                sendResponse({ success: deleted });
            });
            return true;
        }
        case 'clearHistory': {
            historyManager.clearHistory(function(cleared) {
                sendResponse({ success: cleared });
            });
            return true;
        }
        default: {
            sendResponse({ success: false, error: 'Unknown action' });
            return false;
        }
    }
});
