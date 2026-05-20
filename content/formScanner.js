var FormScanner = (function() {
    function FormScanner() {
        this.observer = null;
    }

    FormScanner.prototype.scanFormFields = function() {
        var fields = [];

        var inputs = document.querySelectorAll('input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]):not([type="image"]):not([type="file"])');
        for (var i = 0; i < inputs.length; i++) {
            if (this.isVisible(inputs[i]) && !this.isExcludedField(inputs[i])) {
                fields.push(this.extractFieldInfo(inputs[i]));
            }
        }

        var selects = document.querySelectorAll('select');
        for (var j = 0; j < selects.length; j++) {
            if (this.isVisible(selects[j]) && !this.isExcludedField(selects[j])) {
                fields.push(this.extractFieldInfo(selects[j]));
            }
        }

        var textareas = document.querySelectorAll('textarea');
        for (var k = 0; k < textareas.length; k++) {
            if (this.isVisible(textareas[k]) && !this.isExcludedField(textareas[k])) {
                fields.push(this.extractFieldInfo(textareas[k]));
            }
        }

        var editables = document.querySelectorAll('[contenteditable="true"]');
        for (var m = 0; m < editables.length; m++) {
            if (this.isVisible(editables[m]) && !this.isExcludedField(editables[m])) {
                fields.push(this.extractFieldInfo(editables[m]));
            }
        }

        return fields;
    };

    FormScanner.prototype.extractFieldInfo = function(element) {
        var tagName = element.tagName.toLowerCase();
        var type = element.type || tagName;
        var id = element.id || '';
        var name = element.name || '';
        var label = this.getFieldLabel(element);
        var placeholder = element.placeholder || '';
        var ariaLabel = element.getAttribute('aria-label') || '';

        var fieldType = 'text';
        if (tagName === 'select') {
            fieldType = 'select';
        } else if (tagName === 'textarea') {
            fieldType = 'textarea';
        } else if (type === 'checkbox') {
            fieldType = 'checkbox';
        } else if (type === 'radio') {
            fieldType = 'radio';
        } else if (type === 'email' || type === 'tel' || type === 'number' || type === 'date' || type === 'url') {
            fieldType = type;
        } else if (tagName === 'div' && element.contentEditable === 'true') {
            fieldType = 'contenteditable';
        }

        var suggestions = this.inferFieldSuggestions(label, placeholder, id, name);

        return {
            element: element,
            tagName: tagName,
            type: type,
            id: id,
            name: name,
            label: label,
            placeholder: placeholder,
            ariaLabel: ariaLabel,
            fieldType: fieldType,
            suggestions: suggestions,
            value: element.value || element.innerText || ''
        };
    };

    FormScanner.prototype.getFieldLabel = function(element) {
        var label = '';

        if (element.id) {
            var labelElement = document.querySelector('label[for="' + element.id + '"]');
            if (labelElement) {
                label = labelElement.textContent.trim();
            }
        }

        if (!label) {
            var parent = element.parentElement;
            if (parent) {
                var prevSibling = parent.previousElementSibling;
                if (prevSibling && (prevSibling.tagName === 'LABEL' || prevSibling.classList.contains('label'))) {
                    label = prevSibling.textContent.trim();
                }

                if (!label) {
                    var labels = parent.querySelectorAll('label');
                    if (labels.length > 0) {
                        label = labels[0].textContent.trim();
                    }
                }
            }
        }

        if (!label && element.name) {
            label = this.formatFieldName(element.name);
        }

        return label || element.placeholder || element.id || '未知字段';
    };

    FormScanner.prototype.formatFieldName = function(name) {
        return name
            .replace(/[_-]/g, ' ')
            .replace(/([a-z])([A-Z])/g, '$1 $2')
            .replace(/\b\w/g, function(l) { return l.toUpperCase(); });
    };

    FormScanner.prototype.inferFieldSuggestions = function(label, placeholder, id, name) {
        var text = (label + ' ' + placeholder + ' ' + id + ' ' + name).toLowerCase();
        var suggestions = [];

        var patterns = {
            name: /姓名|名字|name|名称|username/i,
            phone: /电话|手机|phone|tel|mobile/i,
            email: /邮箱|邮件|email|e-mail/i,
            id: /身份证|idcard|id.?card/i,
            address: /地址|住址|address/i,
            city: /城市|市|city/i,
            date: /日期|时间|date|time/i,
            amount: /金额|数目|amount|money|total/i,
            company: /公司|企业|company|corp/i,
            job: /职位|职务|job|title|position/i,
            gender: /性别|gender/i,
            age: /年龄|age/i,
            zip: /邮编|zip|postal/i,
            bank: /银行|bank/i,
            card: /卡号|card/i,
            reason: /原因|事由|reason/i,
            remark: /备注|说明|remark|note/i
        };

        var keys = Object.keys(patterns);
        for (var i = 0; i < keys.length; i++) {
            var field = keys[i];
            if (patterns[field].test(text)) {
                suggestions.push(field);
            }
        }

        return suggestions;
    };

    FormScanner.prototype.isVisible = function(element) {
        var style = window.getComputedStyle(element);
        return style.display !== 'none'
            && style.visibility !== 'hidden'
            && style.opacity !== '0'
            && element.offsetParent !== null;
    };

    FormScanner.prototype.isExcludedField = function(element) {
        var excludePatterns = [
            /password/i,
            /captcha/i,
            /verify/i,
            /code/i,
            /token/i,
            /csrf/i,
            /_token/i,
            /hidden/i
        ];

        var id = (element.id || '').toLowerCase();
        var name = (element.name || '').toLowerCase();
        var type = (element.type || '').toLowerCase();

        for (var i = 0; i < excludePatterns.length; i++) {
            if (excludePatterns[i].test(id) || excludePatterns[i].test(name) || excludePatterns[i].test(type)) {
                return true;
            }
        }
        return false;
    };

    FormScanner.prototype.startObserving = function() {
        if (this.observer) {
            this.observer.disconnect();
        }

        this.observer = new MutationObserver(function(mutations) {
            var shouldRescan = false;

            for (var i = 0; i < mutations.length; i++) {
                if (mutations[i].type === 'childList' && mutations[i].addedNodes.length > 0) {
                    shouldRescan = true;
                }
            }

            if (shouldRescan) {
                console.log('DOM changed, form may need rescanning');
            }
        });

        this.observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    };

    FormScanner.prototype.stopObserving = function() {
        if (this.observer) {
            this.observer.disconnect();
            this.observer = null;
        }
    };

    return FormScanner;
})();

window.formScanner = new FormScanner();

if (typeof chrome !== 'undefined' && chrome.runtime && !window.__formScannerListenerAdded) {
    window.__formScannerListenerAdded = true;
    chrome.runtime.onMessage.addListener(function(message, sender, sendResponse) {
        if (message.action === 'scanForm') {
            var fields = window.formScanner.scanFormFields();
            var serialized = [];
            for (var i = 0; i < fields.length; i++) {
                serialized.push({
                    tagName: fields[i].tagName,
                    type: fields[i].type,
                    id: fields[i].id,
                    name: fields[i].name,
                    label: fields[i].label,
                    placeholder: fields[i].placeholder,
                    ariaLabel: fields[i].ariaLabel,
                    fieldType: fields[i].fieldType,
                    suggestions: fields[i].suggestions,
                    value: fields[i].value
                });
            }
            sendResponse({ success: true, fields: serialized });
        } else if (message.action === 'matchFields') {
            var formFields = window.formScanner.scanFormFields();
            var aiFields = message.aiFields || [];
            var matchedResults = window.formFiller.matchFields(aiFields, formFields);

            var serializedMatches = [];
            for (var m = 0; m < matchedResults.length; m++) {
                var match = matchedResults[m];
                serializedMatches.push({
                    aiLabel: match.label,
                    aiValue: match.value,
                    aiConfidence: match.confidence,
                    formLabel: match.formLabel || '',
                    formFieldType: match.fieldType,
                    formFieldId: match.formFieldId || '',
                    formFieldName: match.formFieldName || ''
                });
            }

            var unmatchedAi = [];
            var matchedAiLabels = [];
            for (var j = 0; j < matchedResults.length; j++) {
                matchedAiLabels.push(matchedResults[j].label);
            }
            for (var k = 0; k < aiFields.length; k++) {
                if (matchedAiLabels.indexOf(aiFields[k].label || aiFields[k].field) === -1) {
                    unmatchedAi.push({
                        label: aiFields[k].label || aiFields[k].field,
                        value: aiFields[k].value
                    });
                }
            }

            var serializedFormFields = [];
            var matchedFormLabels = [];
            for (var f = 0; f < matchedResults.length; f++) {
                if (matchedResults[f].formLabel) {
                    matchedFormLabels.push(matchedResults[f].formLabel);
                }
            }
            for (var ff = 0; ff < formFields.length; ff++) {
                var fld = formFields[ff];
                serializedFormFields.push({
                    label: fld.label,
                    fieldType: fld.fieldType,
                    id: fld.id,
                    name: fld.name,
                    placeholder: fld.placeholder,
                    matched: matchedFormLabels.indexOf(fld.label) !== -1
                });
            }

            sendResponse({
                success: true,
                matches: serializedMatches,
                unmatched: unmatchedAi,
                formFields: serializedFormFields,
                formFieldCount: formFields.length
            });
        } else if (message.action === 'startObserving') {
            window.formScanner.startObserving();
            sendResponse({ success: true });
        } else if (message.action === 'stopObserving') {
            window.formScanner.stopObserving();
            sendResponse({ success: true });
        }
        return false;
    });
}
