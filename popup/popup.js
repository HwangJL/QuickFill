var PopupManager = (function() {
    function PopupManager() {
        this.currentPage = 'home';
        this.uploadedImages = [];
        this.recognitionResults = null;
        this.lastRecognitionType = null;
        this.currentHistoryItem = null;
        this.init();
    }

    PopupManager.prototype.init = function() {
        this.bindEvents();
        this.loadConfig();
    };

    PopupManager.prototype.bindEvents = function() {
        var self = this;

        var backBtns = document.querySelectorAll('.back-btn');
        for (var i = 0; i < backBtns.length; i++) {
            (function(btn) {
                btn.addEventListener('click', function(e) {
                    var targetPage = e.currentTarget.getAttribute('data-page');
                    self.switchPage(targetPage);
                });
            })(backBtns[i]);
        }

        document.getElementById('settingsBtn').addEventListener('click', function() {
            self.switchPage('config');
        });

        document.getElementById('imageOption').addEventListener('click', function() {
            self.switchPage('image');
        });

        document.getElementById('textOption').addEventListener('click', function() {
            self.switchPage('text');
        });

        document.getElementById('historyBtn').addEventListener('click', function() {
            self.switchPage('history');
            self.loadHistory();
        });

        document.getElementById('helpBtn').addEventListener('click', function() {
            self.switchPage('help');
        });

        this.bindUploadEvents();
        this.bindTextInputEvents();
        this.bindConfigEvents();
        this.bindPreviewEvents();
    };

    PopupManager.prototype.bindUploadEvents = function() {
        var self = this;
        var uploadArea = document.getElementById('uploadArea');
        var fileInput = document.getElementById('fileInput');
        var selectFileBtn = document.getElementById('selectFileBtn');

        uploadArea.addEventListener('click', function() {
            fileInput.click();
        });

        uploadArea.addEventListener('dragover', function(e) {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });

        uploadArea.addEventListener('dragleave', function() {
            uploadArea.classList.remove('dragover');
        });

        uploadArea.addEventListener('drop', function(e) {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            var files = Array.prototype.slice.call(e.dataTransfer.files);
            self.handleFiles(files);
        });

        selectFileBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            fileInput.click();
        });

        fileInput.addEventListener('change', function(e) {
            var files = Array.prototype.slice.call(e.target.files);
            self.handleFiles(files);
        });

        document.getElementById('addMoreBtn').addEventListener('click', function() {
            fileInput.click();
        });

        document.getElementById('clearImagesBtn').addEventListener('click', function() {
            self.clearImages();
        });

        document.getElementById('startImageRecognitionBtn').addEventListener('click', function() {
            self.startRecognition('image');
        });
    };

    PopupManager.prototype.bindTextInputEvents = function() {
        var self = this;
        var textInput = document.getElementById('textInput');
        var charCount = document.getElementById('charCount');
        var startBtn = document.getElementById('startTextRecognitionBtn');

        textInput.addEventListener('input', function() {
            var length = textInput.value.length;
            charCount.textContent = length;
            startBtn.disabled = length === 0;
        });

        textInput.addEventListener('focus', function() {
            textInput.parentElement.classList.add('focus');
        });

        textInput.addEventListener('blur', function() {
            textInput.parentElement.classList.remove('focus');
        });

        document.getElementById('clearTextBtn').addEventListener('click', function() {
            textInput.value = '';
            charCount.textContent = '0';
            startBtn.disabled = true;
        });

        startBtn.addEventListener('click', function() {
            self.startRecognition('text');
        });
    };

    PopupManager.prototype.bindConfigEvents = function() {
        var self = this;
        var providerSelect = document.getElementById('aiProvider');
        var additionalConfig = document.getElementById('additionalConfig');
        var customApiConfig = document.getElementById('customApiConfig');
        var toggleVisibility = document.getElementById('toggleApiKeyVisibility');
        var apiKeyInput = document.getElementById('apiKey');

        providerSelect.addEventListener('change', function(e) {
            var provider = e.target.value;
            var needsSecret = (provider === 'baidu' || provider === 'alibaba');
            if (needsSecret) {
                additionalConfig.classList.remove('is-hidden');
            } else {
                additionalConfig.classList.add('is-hidden');
            }

            if (provider === 'custom') {
                customApiConfig.classList.remove('is-hidden');
            } else {
                customApiConfig.classList.add('is-hidden');
            }
        });

        toggleVisibility.addEventListener('click', function() {
            var isPassword = apiKeyInput.type === 'password';
            apiKeyInput.type = isPassword ? 'text' : 'password';
            toggleVisibility.textContent = isPassword ? '\uD83D\uDE48' : '\uD83D\uDC41\uFE0F';
        });

        document.getElementById('testConnectionBtn').addEventListener('click', function() {
            self.testConnection();
        });

        document.getElementById('saveConfigBtn').addEventListener('click', function() {
            self.saveConfig();
        });
    };

    PopupManager.prototype.bindPreviewEvents = function() {
        var self = this;

        document.getElementById('confirmFillBtn').addEventListener('click', function() {
            self.confirmFill();
        });

        document.getElementById('reRecognizeBtn').addEventListener('click', function() {
            self.switchPage('home');
        });

        document.getElementById('retryBtn').addEventListener('click', function() {
            self.retryLastRecognition();
        });

        document.getElementById('errorBackBtn').addEventListener('click', function() {
            self.switchPage('home');
        });

        document.getElementById('historyRefillBtn').addEventListener('click', function() {
            if (self.currentHistoryItem && self.currentHistoryItem.results && self.currentHistoryItem.results.fields) {
                self.recognitionResults = self.currentHistoryItem.results;
                self.scanAndMatch();
            } else {
                self.showToast('没有可回填的数据', 'error');
            }
        });

        document.getElementById('historyDeleteBtn').addEventListener('click', function() {
            if (self.currentHistoryItem && self.currentHistoryItem.id) {
                chrome.runtime.sendMessage({
                    action: 'deleteHistoryItem',
                    id: self.currentHistoryItem.id
                }, function(response) {
                    if (chrome.runtime.lastError || !response || !response.success) {
                        self.showToast('删除失败', 'error');
                        return;
                    }
                    self.showToast('已删除', 'success');
                    self.switchPage('history');
                    self.loadHistory();
                });
            }
        });
    };

    PopupManager.prototype.switchPage = function(pageId) {
        var pages = document.querySelectorAll('.page');
        for (var i = 0; i < pages.length; i++) {
            pages[i].classList.remove('active');
        }
        var targetPage = document.getElementById(pageId + 'Page');
        if (targetPage) {
            targetPage.classList.add('active');
        }
        this.currentPage = pageId;
    };

    PopupManager.prototype.handleFiles = function(files) {
        var self = this;
        var validFiles = [];
        for (var i = 0; i < files.length; i++) {
            var file = files[i];
            var isImage = file.type.indexOf('image/') === 0;
            var isPDF = file.type === 'application/pdf';
            var isValidSize = file.size <= 10 * 1024 * 1024;
            if ((isImage || isPDF) && isValidSize) {
                validFiles.push(file);
            }
        }

        for (var j = 0; j < validFiles.length; j++) {
            (function(file) {
                var reader = new FileReader();
                reader.onload = function(e) {
                    self.uploadedImages.push({
                        file: file,
                        dataUrl: e.target.result,
                        name: file.name
                    });
                    self.updateImagePreview();
                };
                reader.readAsDataURL(file);
            })(validFiles[j]);
        }
    };

    PopupManager.prototype.updateImagePreview = function() {
        var self = this;
        var previewArea = document.getElementById('previewArea');
        var imageList = document.getElementById('imageList');
        var imageCount = document.getElementById('imageCount');
        var clearBtn = document.getElementById('clearImagesBtn');
        var startBtn = document.getElementById('startImageRecognitionBtn');

        if (this.uploadedImages.length > 0) {
            previewArea.classList.remove('is-hidden');
            imageCount.textContent = this.uploadedImages.length;
            clearBtn.classList.remove('is-hidden');
            startBtn.classList.remove('is-hidden');
            startBtn.disabled = false;

            imageList.innerHTML = '';
            for (var i = 0; i < this.uploadedImages.length; i++) {
                var img = this.uploadedImages[i];
                var item = document.createElement('div');
                item.className = 'image-item';
                item.innerHTML = '<img src="' + img.dataUrl + '" alt="' + img.name + '">' +
                    '<button class="remove-btn" data-index="' + i + '">\u00D7</button>';
                imageList.appendChild(item);
            }

            var removeBtns = imageList.querySelectorAll('.remove-btn');
            for (var j = 0; j < removeBtns.length; j++) {
                (function(btn) {
                    btn.addEventListener('click', function(e) {
                        e.stopPropagation();
                        var index = parseInt(btn.getAttribute('data-index'), 10);
                        self.removeImage(index);
                    });
                })(removeBtns[j]);
            }
        } else {
            previewArea.classList.add('is-hidden');
            clearBtn.classList.add('is-hidden');
            startBtn.classList.add('is-hidden');
        }
    };

    PopupManager.prototype.removeImage = function(index) {
        this.uploadedImages.splice(index, 1);
        this.updateImagePreview();
    };

    PopupManager.prototype.clearImages = function() {
        this.uploadedImages = [];
        this.updateImagePreview();
    };

    PopupManager.prototype.startRecognition = function(type) {
        var self = this;
        this.lastRecognitionType = type;

        if (type === 'image') {
            if (this.uploadedImages.length === 0) {
                this.showToast('请先上传图片', 'warning');
                return;
            }
        } else {
            var text = document.getElementById('textInput').value;
            if (!text.trim()) {
                this.showToast('请输入要识别的文本', 'warning');
                return;
            }
        }

        this.loadAISettings(function(config) {
            if (!config || !config.apiKey) {
                self.showToast('请先配置AI服务', 'warning');
                self.switchPage('config');
                return;
            }

            self.switchPage('loading');

            self.performRecognition(type, config, function(err, results) {
                if (err) {
                    self.showError(err.message || '识别失败，请稍后重试');
                } else {
                    self.recognitionResults = results;
                    self.displayResults(results);
                    self.saveToHistory(type, results);
                }
            });
        });
    };

    PopupManager.prototype.performRecognition = function(type, config, callback) {
        var data;
        if (type === 'image') {
            var imageUrls = [];
            for (var i = 0; i < this.uploadedImages.length; i++) {
                imageUrls.push(this.uploadedImages[i].dataUrl);
            }
            data = imageUrls;
        } else {
            data = document.getElementById('textInput').value;
        }

        chrome.runtime.sendMessage({
            action: 'performRecognition',
            type: type,
            data: data,
            config: config
        }, function(response) {
            if (chrome.runtime.lastError) {
                callback(new Error(chrome.runtime.lastError.message));
                return;
            }
            if (!response) {
                callback(new Error('无法连接到后台服务'));
                return;
            }
            if (response.success) {
                callback(null, response.results);
            } else {
                callback(new Error(response.error || '识别服务调用失败'));
            }
        });
    };

    PopupManager.prototype.displayResults = function(results) {
        this.scanAndMatch();
    };

    PopupManager.prototype.scanAndMatch = function() {
        var self = this;
        if (!this.recognitionResults || !this.recognitionResults.fields) {
            this.showToast('没有识别结果', 'error');
            return;
        }

        this.switchPage('loading');

        chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
            if (!tabs || !tabs[0]) {
                self.showError('无法获取当前标签页');
                return;
            }

            var tabId = tabs[0].id;

            var doMatch = function() {
                chrome.tabs.sendMessage(tabId, {
                    action: 'matchFields',
                    aiFields: self.recognitionResults.fields
                }, function(response) {
                    if (chrome.runtime.lastError || !response || !response.success) {
                        self.showError('无法扫描当前页面表单，请确保已打开包含表单的网页');
                        return;
                    }
                    self.displayMatchResults(response);
                });
            };

            chrome.scripting.executeScript({
                target: { tabId: tabId },
                files: ['content/formScanner.js', 'content/formFiller.js', 'content/fieldMatcher.js']
            }, function() {
                if (chrome.runtime.lastError) {
                    doMatch();
                    return;
                }
                setTimeout(doMatch, 100);
            });
        });
    };

    PopupManager.prototype.displayMatchResults = function(matchData) {
        this.switchPage('preview');

        var summary = document.getElementById('matchSummary');
        var formFieldsList = document.getElementById('formFieldsList');
        var matchedFields = document.getElementById('matchedFields');
        var unmatchedFields = document.getElementById('unmatchedFields');

        var matches = matchData.matches || [];
        var unmatched = matchData.unmatched || [];
        var formFields = matchData.formFields || [];
        var formFieldCount = matchData.formFieldCount || 0;

        summary.innerHTML = '当前页面检测到 <strong>' + formFieldCount + '</strong> 个表单字段，' +
            'AI识别结果匹配 <strong>' + matches.length + '</strong> 个字段' +
            (unmatched.length > 0 ? '，<strong>' + unmatched.length + '</strong> 个字段未匹配' : '');

        formFieldsList.innerHTML = '';
        if (formFields.length > 0) {
            for (var f = 0; f < formFields.length; f++) {
                var ff = formFields[f];
                var tag = document.createElement('span');
                tag.className = 'form-field-tag' + (ff.matched ? ' matched' : '');
                tag.textContent = ff.label || ff.name || ff.id || ff.fieldType;
                formFieldsList.appendChild(tag);
            }
        } else {
            formFieldsList.innerHTML = '<p style="font-size:13px;color:var(--text-secondary);">未检测到表单字段</p>';
        }

        matchedFields.innerHTML = '';
        if (matches.length > 0) {
            for (var i = 0; i < matches.length; i++) {
                var match = matches[i];
                var item = document.createElement('div');
                item.className = 'match-item';
                item.innerHTML =
                    '<div class="match-source">' +
                        '<div class="match-source-label">AI识别</div>' +
                        '<div class="match-source-value">' + (match.aiLabel || '') + ': ' + (match.aiValue || '') + '</div>' +
                    '</div>' +
                    '<div class="match-arrow">→</div>' +
                    '<div class="match-target">' +
                        '<div class="match-target-label">表单字段</div>' +
                        '<div class="match-target-value">' + (match.formLabel || match.formFieldId || match.formFieldName || '未知') + '</div>' +
                    '</div>';
                matchedFields.appendChild(item);
            }
        } else {
            matchedFields.innerHTML = '<p style="font-size:13px;color:var(--text-secondary);padding:12px;">未找到匹配的表单字段</p>';
        }

        unmatchedFields.innerHTML = '';
        if (unmatched.length > 0) {
            for (var j = 0; j < unmatched.length; j++) {
                var u = unmatched[j];
                var uItem = document.createElement('div');
                uItem.className = 'unmatched-item';
                uItem.innerHTML =
                    '<span class="unmatched-item-label">' + (u.label || '') + '</span>' +
                    '<span class="unmatched-item-value">' + (u.value || '') + '</span>';
                unmatchedFields.appendChild(uItem);
            }
        } else {
            unmatchedFields.innerHTML = '<p style="font-size:13px;color:var(--text-secondary);padding:12px;">所有字段均已匹配</p>';
        }
    };

    PopupManager.prototype.confirmFill = function() {
        var self = this;
        if (!this.recognitionResults || !this.recognitionResults.fields) {
            this.showToast('没有可回填的数据', 'error');
            return;
        }

        chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
            if (!tabs || !tabs[0]) {
                self.showToast('无法获取当前标签页', 'error');
                return;
            }

            var tabId = tabs[0].id;

            var sendFillMessage = function() {
                chrome.tabs.sendMessage(tabId, {
                    action: 'fillForm',
                    fields: self.recognitionResults.fields
                }, function(response) {
                    if (chrome.runtime.lastError) {
                        self.showToast('无法与页面通信，请刷新页面后重试', 'error');
                        return;
                    }
                    if (response && response.success) {
                        var results = response.results || {};
                        var successCount = (results.success || []).length;
                        var failedCount = (results.failed || []).length;
                        if (successCount > 0) {
                            self.showToast('回填成功 ' + successCount + ' 个字段' + (failedCount > 0 ? '，' + failedCount + ' 个失败' : ''), 'success');
                        } else {
                            self.showToast('未找到可回填的表单字段', 'warning');
                        }
                    } else {
                        self.showToast((response && response.error) || '回填失败', 'error');
                    }
                });
            };

            chrome.scripting.executeScript({
                target: { tabId: tabId },
                files: ['content/formScanner.js', 'content/formFiller.js', 'content/fieldMatcher.js']
            }, function() {
                if (chrome.runtime.lastError) {
                    sendFillMessage();
                    return;
                }
                setTimeout(sendFillMessage, 100);
            });
        });
    };

    PopupManager.prototype.retryLastRecognition = function() {
        if (this.lastRecognitionType) {
            this.startRecognition(this.lastRecognitionType);
        } else {
            this.switchPage('home');
        }
    };

    PopupManager.prototype.testConnection = function() {
        var self = this;
        var config = {
            provider: document.getElementById('aiProvider').value,
            apiKey: document.getElementById('apiKey').value,
            apiSecret: document.getElementById('apiSecret').value,
            apiBaseUrl: document.getElementById('apiBaseUrl').value,
            apiModel: document.getElementById('apiModel').value
        };

        if (!config.provider || !config.apiKey) {
            this.showToast('请填写完整信息', 'warning');
            return;
        }

        if (config.provider === 'custom' && !config.apiBaseUrl) {
            this.showToast('请填写API调用地址', 'warning');
            return;
        }

        this.showToast('正在测试连接...', 'info');

        chrome.runtime.sendMessage({
            action: 'testConnection',
            config: config
        }, function(response) {
            if (chrome.runtime.lastError) {
                self.showToast('连接测试失败', 'error');
                return;
            }
            if (response && response.success) {
                self.showToast('连接成功！', 'success');
            } else {
                self.showToast('连接失败', 'error');
            }
        });
    };

    PopupManager.prototype.saveConfig = function() {
        var self = this;
        var config = {
            provider: document.getElementById('aiProvider').value,
            apiKey: document.getElementById('apiKey').value,
            apiSecret: document.getElementById('apiSecret').value,
            apiBaseUrl: document.getElementById('apiBaseUrl').value,
            apiModel: document.getElementById('apiModel').value
        };

        if (!config.provider || !config.apiKey) {
            this.showToast('请填写完整信息', 'warning');
            return;
        }

        if (config.provider === 'custom' && !config.apiBaseUrl) {
            this.showToast('请填写API调用地址', 'warning');
            return;
        }

        chrome.runtime.sendMessage({
            action: 'saveConfig',
            config: config
        }, function(response) {
            if (chrome.runtime.lastError) {
                self.showToast('保存失败', 'error');
                return;
            }
            if (response && response.success) {
                self.showToast('配置已保存', 'success');
            } else {
                self.showToast('保存失败', 'error');
            }
        });
    };

    PopupManager.prototype.loadConfig = function() {
        var self = this;
        chrome.runtime.sendMessage({ action: 'loadConfig' }, function(response) {
            if (chrome.runtime.lastError || !response || !response.config) {
                return;
            }
            var config = response.config;
            if (config.provider) {
                document.getElementById('aiProvider').value = config.provider;

                var customApiConfig = document.getElementById('customApiConfig');
                if (config.provider === 'custom') {
                    customApiConfig.classList.remove('is-hidden');
                } else {
                    customApiConfig.classList.add('is-hidden');
                }

                var additionalConfig = document.getElementById('additionalConfig');
                if (config.provider === 'baidu' || config.provider === 'alibaba') {
                    additionalConfig.classList.remove('is-hidden');
                } else {
                    additionalConfig.classList.add('is-hidden');
                }
            }
            if (config.apiKey) {
                document.getElementById('apiKey').value = config.apiKey;
            }
            if (config.apiSecret) {
                document.getElementById('apiSecret').value = config.apiSecret;
            }
            if (config.apiBaseUrl) {
                document.getElementById('apiBaseUrl').value = config.apiBaseUrl;
            }
            if (config.apiModel) {
                document.getElementById('apiModel').value = config.apiModel;
            }
        });
    };

    PopupManager.prototype.loadAISettings = function(callback) {
        chrome.runtime.sendMessage({ action: 'loadConfig' }, function(response) {
            if (chrome.runtime.lastError || !response) {
                callback(null);
                return;
            }
            callback(response.config);
        });
    };

    PopupManager.prototype.loadHistory = function() {
        var self = this;
        chrome.runtime.sendMessage({ action: 'loadHistory' }, function(response) {
            var historyList = document.getElementById('historyList');

            if (chrome.runtime.lastError || !response || !response.history || response.history.length === 0) {
                historyList.innerHTML = '<div class="empty-state"><p>暂无历史记录</p></div>';
                return;
            }

            historyList.innerHTML = '';
            for (var i = 0; i < response.history.length; i++) {
                (function(item) {
                    var fieldCount = 0;
                    if (item.results && item.results.fields) {
                        fieldCount = item.results.fields.length;
                    }

                    var historyItem = document.createElement('div');
                    historyItem.className = 'history-item';

                    var iconDiv = document.createElement('div');
                    iconDiv.className = 'history-item-icon';
                    iconDiv.textContent = item.type === 'image' ? '\uD83D\uDDBC\uFE0F' : '\uD83D\uDCDD';

                    var infoDiv = document.createElement('div');
                    infoDiv.className = 'history-item-info';

                    var titleDiv = document.createElement('div');
                    titleDiv.className = 'history-item-title';
                    titleDiv.textContent = item.type === 'image' ? '图片识别' : '文本识别';

                    var metaDiv = document.createElement('div');
                    metaDiv.className = 'history-item-meta';

                    var timeSpan = document.createElement('span');
                    timeSpan.textContent = new Date(item.timestamp).toLocaleString();

                    var badgeSpan = document.createElement('span');
                    badgeSpan.className = 'history-item-badge';
                    badgeSpan.textContent = fieldCount + '个字段';

                    metaDiv.appendChild(timeSpan);
                    metaDiv.appendChild(badgeSpan);

                    infoDiv.appendChild(titleDiv);
                    infoDiv.appendChild(metaDiv);

                    var arrowDiv = document.createElement('div');
                    arrowDiv.className = 'history-item-arrow';
                    arrowDiv.textContent = '\u203A';

                    historyItem.appendChild(iconDiv);
                    historyItem.appendChild(infoDiv);
                    historyItem.appendChild(arrowDiv);

                    historyItem.addEventListener('click', function() {
                        self.showHistoryDetail(item);
                    });

                    historyList.appendChild(historyItem);
                })(response.history[i]);
            }
        });
    };

    PopupManager.prototype.saveToHistory = function(type, results) {
        var originalInput = null;
        if (type === 'image') {
            originalInput = {
                type: 'image',
                imageCount: this.uploadedImages.length,
                thumbnails: []
            };
            for (var i = 0; i < this.uploadedImages.length; i++) {
                originalInput.thumbnails.push({
                    dataUrl: this.uploadedImages[i].dataUrl,
                    name: this.uploadedImages[i].name
                });
            }
        } else {
            originalInput = {
                type: 'text',
                text: document.getElementById('textInput').value
            };
        }

        chrome.runtime.sendMessage({
            action: 'saveHistory',
            type: type,
            results: results,
            originalInput: originalInput
        });
    };

    PopupManager.prototype.showError = function(message) {
        document.getElementById('errorMessage').textContent = message;
        this.switchPage('error');
    };

    PopupManager.prototype.showHistoryDetail = function(item) {
        this.currentHistoryItem = item;
        this.switchPage('historyDetail');

        var originalContent = document.getElementById('historyOriginalContent');
        var recognizedFields = document.getElementById('historyRecognizedFields');
        var unmatchedFields = document.getElementById('historyUnmatchedFields');

        originalContent.innerHTML = '';
        recognizedFields.innerHTML = '';
        unmatchedFields.innerHTML = '';

        if (item.originalInput && item.originalInput.type === 'image') {
            var imagesDiv = document.createElement('div');
            imagesDiv.className = 'detail-original-images';
            var thumbnails = item.originalInput.thumbnails || [];
            for (var i = 0; i < thumbnails.length; i++) {
                var img = document.createElement('img');
                img.src = thumbnails[i].dataUrl;
                img.alt = thumbnails[i].name || 'image';
                imagesDiv.appendChild(img);
            }
            if (thumbnails.length === 0) {
                originalContent.innerHTML = '<p>共上传 ' + (item.originalInput.imageCount || 0) + ' 张图片</p>';
            } else {
                originalContent.appendChild(imagesDiv);
            }
        } else if (item.originalInput && item.originalInput.type === 'text') {
            var textDiv = document.createElement('div');
            textDiv.className = 'detail-original-text';
            textDiv.textContent = item.originalInput.text || '(无文本内容)';
            originalContent.appendChild(textDiv);
        } else {
            originalContent.innerHTML = '<p>原始输入未保存</p>';
        }

        if (item.results && item.results.fields && item.results.fields.length > 0) {
            for (var j = 0; j < item.results.fields.length; j++) {
                var field = item.results.fields[j];
                var confidenceClass = field.confidence >= 0.9 ? 'confidence-high'
                    : field.confidence >= 0.7 ? 'confidence-medium'
                    : 'confidence-low';

                var fieldItem = document.createElement('div');
                fieldItem.className = 'field-item';
                fieldItem.innerHTML = '<div>' +
                    '<div class="field-label">' + (field.label || '') + '</div>' +
                    '<div class="field-value">' + (field.value || '') +
                    ' <span class="field-confidence ' + confidenceClass + '">' +
                    Math.round((field.confidence || 0.9) * 100) + '%</span></div>' +
                    '</div>';
                recognizedFields.appendChild(fieldItem);
            }
        } else {
            recognizedFields.innerHTML = '<p style="font-size:13px;color:var(--text-secondary);">无识别结果</p>';
        }

        if (item.results && item.results.unmatched && item.results.unmatched.length > 0) {
            unmatchedFields.innerHTML = '<p>' + item.results.unmatched.join(', ') + '</p>';
        } else {
            unmatchedFields.innerHTML = '<p style="font-size:13px;color:var(--text-secondary);">暂无未匹配字段</p>';
        }
    };

    PopupManager.prototype.showToast = function(message, type) {
        var toast = document.createElement('div');
        toast.className = 'toast ' + (type || 'info');
        toast.textContent = message;
        document.body.appendChild(toast);

        setTimeout(function() {
            toast.classList.add('fade-out');
            setTimeout(function() {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, 2500);
    };

    return PopupManager;
})();

document.addEventListener('DOMContentLoaded', function() {
    new PopupManager();
});
