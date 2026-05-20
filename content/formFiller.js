var FormFiller = (function() {
    function FormFiller() {
        this.highlightedElements = [];
    }

    FormFiller.prototype.fillForm = function(fields) {
        var results = {
            success: [],
            failed: []
        };

        if (typeof window.formScanner === 'undefined') {
            results.failed.push({
                label: '系统错误',
                reason: '表单扫描器未加载'
            });
            return results;
        }

        var formFields = window.formScanner.scanFormFields();
        var matchedFields = this.matchFields(fields, formFields);

        for (var i = 0; i < matchedFields.length; i++) {
            var match = matchedFields[i];
            var success = this.fillField(match.targetElement, match.value, match.fieldType);
            if (success) {
                results.success.push({
                    label: match.label,
                    value: match.value
                });
                this.highlightElement(match.targetElement);
            } else {
                results.failed.push({
                    label: match.label,
                    reason: '填写失败'
                });
            }
        }

        var self = this;
        setTimeout(function() {
            self.clearHighlights();
        }, 3000);

        return results;
    };

    FormFiller.prototype.fillField = function(element, value, fieldType) {
        if (!element) {
            return false;
        }

        try {
            if (element.contentEditable === 'true') {
                element.innerText = value;
                this.triggerInputEvent(element);
                return true;
            }

            switch (fieldType) {
                case 'select':
                    return this.fillSelect(element, value);
                case 'checkbox':
                    return this.fillCheckbox(element, value);
                case 'radio':
                    return this.fillRadio(element, value);
                case 'textarea':
                    element.value = value;
                    this.triggerInputEvent(element);
                    return true;
                default:
                    element.value = value;
                    this.triggerInputEvent(element);
                    return true;
            }
        } catch (error) {
            return false;
        }
    };

    FormFiller.prototype.fillSelect = function(element, value) {
        var options = element.options;
        var normalizedValue = value.toLowerCase().trim();

        var bestMatch = null;
        var bestScore = 0;

        for (var i = 0; i < options.length; i++) {
            var option = options[i];
            var optionText = option.textContent.toLowerCase().trim();
            var optionValue = option.value.toLowerCase().trim();

            var score = 0;

            if (optionText === normalizedValue || optionValue === normalizedValue) {
                score = 100;
            } else if (optionText.indexOf(normalizedValue) !== -1 || normalizedValue.indexOf(optionText) !== -1) {
                score = 80;
            } else if (this.calculateSimilarity(optionText, normalizedValue) > 0.7) {
                score = this.calculateSimilarity(optionText, normalizedValue) * 80;
            }

            if (optionText.indexOf('请选择') !== -1 || optionText.indexOf('选择') !== -1 || optionText === '') {
                score -= 10;
            }

            if (score > bestScore) {
                bestScore = score;
                bestMatch = option;
            }
        }

        if (bestMatch && bestScore > 0) {
            element.value = bestMatch.value;
            this.triggerChangeEvent(element);
            return true;
        }

        return false;
    };

    FormFiller.prototype.fillCheckbox = function(element, value) {
        var normalizedValue = value.toLowerCase().trim();
        var isChecked = normalizedValue === 'true' || normalizedValue === '1' || normalizedValue === 'yes' || normalizedValue === '是' || normalizedValue === '√' || normalizedValue === '✓' || normalizedValue === '✔';
        element.checked = isChecked;
        this.triggerChangeEvent(element);
        return true;
    };

    FormFiller.prototype.fillRadio = function(element, value) {
        var name = element.name;
        var radioGroup = document.querySelectorAll('input[type="radio"][name="' + name + '"]');

        var normalizedValue = value.toLowerCase().trim();

        for (var i = 0; i < radioGroup.length; i++) {
            var radio = radioGroup[i];
            var label = this.getRadioLabel(radio);
            var radioValue = (radio.value || label).toLowerCase().trim();

            var shouldSelect = false;

            if (radioValue === normalizedValue) {
                shouldSelect = true;
            } else if (radioValue.indexOf(normalizedValue) !== -1 || normalizedValue.indexOf(radioValue) !== -1) {
                shouldSelect = true;
            } else if (this.calculateSimilarity(radioValue, normalizedValue) > 0.7) {
                shouldSelect = true;
            }

            if (shouldSelect) {
                radio.checked = true;
                this.triggerChangeEvent(radio);
                return true;
            }
        }

        return false;
    };

    FormFiller.prototype.getRadioLabel = function(radio) {
        var id = radio.id;
        if (id) {
            var label = document.querySelector('label[for="' + id + '"]');
            if (label) {
                return label.textContent.trim();
            }
        }

        var parent = radio.parentElement;
        if (parent) {
            var labelEl = parent.querySelector('label');
            if (labelEl) {
                return labelEl.textContent.trim();
            }
        }

        return radio.value || '';
    };

    FormFiller.prototype.triggerInputEvent = function(element) {
        var inputEvent = new Event('input', { bubbles: true });
        element.dispatchEvent(inputEvent);

        var changeEvent = new Event('change', { bubbles: true });
        element.dispatchEvent(changeEvent);
    };

    FormFiller.prototype.triggerChangeEvent = function(element) {
        var changeEvent = new Event('change', { bubbles: true });
        element.dispatchEvent(changeEvent);
    };

    FormFiller.prototype.matchFields = function(sourceFields, targetFields) {
        var matches = [];
        var usedTargets = [];

        var sortedSources = sourceFields.slice(0).sort(function(a, b) {
            return (b.confidence || 0.9) - (a.confidence || 0.9);
        });

        for (var i = 0; i < sortedSources.length; i++) {
            var source = sortedSources[i];
            var bestMatch = null;
            var bestScore = 0;

            for (var j = 0; j < targetFields.length; j++) {
                if (usedTargets.indexOf(j) !== -1) continue;

                if (!this.isFieldTypeCompatible(source, targetFields[j])) continue;

                var score = this.calculateMatchScore(source, targetFields[j]);

                if (score > bestScore && score > 0.5) {
                    bestScore = score;
                    bestMatch = { target: targetFields[j], index: j };
                }
            }

            if (bestMatch) {
                matches.push({
                    label: source.label || source.field,
                    value: source.value,
                    targetElement: bestMatch.target.element,
                    fieldType: bestMatch.target.fieldType,
                    confidence: bestScore,
                    formLabel: bestMatch.target.label,
                    formFieldId: bestMatch.target.id,
                    formFieldName: bestMatch.target.name
                });
                usedTargets.push(bestMatch.index);
            }
        }

        return matches;
    };

    FormFiller.prototype.isFieldTypeCompatible = function(source, target) {
        var sourceCategory = this.getFieldCategory(source.fieldType || 'text');
        var targetCategory = this.getFieldCategory(target.fieldType);
        return sourceCategory === targetCategory;
    };

    FormFiller.prototype.getFieldCategory = function(fieldType) {
        var textFields = ['text', 'textarea', 'contenteditable', 'email', 'tel', 'number', 'date', 'url'];
        if (textFields.indexOf(fieldType) !== -1) return 'text';
        if (fieldType === 'select') return 'select';
        if (fieldType === 'checkbox') return 'checkbox';
        if (fieldType === 'radio') return 'radio';
        return 'text';
    };

    FormFiller.prototype.calculateMatchScore = function(source, target) {
        var sourceLabel = (source.label || source.field || '').toLowerCase().trim();
        var targetLabel = (target.label || '').toLowerCase().trim();
        var targetPlaceholder = (target.placeholder || '').toLowerCase().trim();
        var targetId = (target.id || '').toLowerCase().trim();
        var targetName = (target.name || '').toLowerCase().trim();

        var score = 0;
        var totalWeight = 0;

        var weights = {
            label: 0.35,
            placeholder: 0.15,
            id: 0.15,
            name: 0.1,
            suggestions: 0.1,
            semantic: 0.15
        };

        var self = this;
        var checkMatch = function(str1, str2) {
            if (str1 === str2) return 1.0;
            if (str1.indexOf(str2) !== -1 || str2.indexOf(str1) !== -1) return 0.8;
            return self.calculateSimilarity(str1, str2);
        };

        totalWeight += weights.label;
        score += checkMatch(sourceLabel, targetLabel) * weights.label;

        totalWeight += weights.placeholder;
        score += checkMatch(sourceLabel, targetPlaceholder) * weights.placeholder;

        totalWeight += weights.id;
        score += checkMatch(sourceLabel, targetId) * weights.id;

        totalWeight += weights.name;
        score += checkMatch(sourceLabel, targetName) * weights.name;

        if (source.suggestions && source.suggestions.length > 0) {
            var targetSuggestions = target.suggestions || [];
            var common = source.suggestions.filter(function(s) { return targetSuggestions.indexOf(s) !== -1; });
            if (common.length > 0) {
                totalWeight += weights.suggestions;
                score += (common.length / Math.max(source.suggestions.length, targetSuggestions.length)) * weights.suggestions;
            }
        }

        if (typeof window.fieldMatcher !== 'undefined') {
            var semanticScore = this.calculateSemanticScore(sourceLabel, targetLabel, targetPlaceholder, targetId, targetName);
            if (semanticScore > 0) {
                totalWeight += weights.semantic;
                score += semanticScore * weights.semantic;
            }
        }

        return score / totalWeight;
    };

    FormFiller.prototype.calculateSemanticScore = function(sourceLabel, targetLabel, targetPlaceholder, targetId, targetName) {
        var matcher = window.fieldMatcher;
        var maxScore = 0;

        var targets = [targetLabel, targetPlaceholder, targetId, targetName];
        for (var t = 0; t < targets.length; t++) {
            if (!targets[t]) continue;
            if (matcher.semanticMatch(sourceLabel, targets[t])) {
                var score = (t === 0) ? 1.0 : (t === 1) ? 0.9 : 0.8;
                if (score > maxScore) maxScore = score;
            }
        }

        return maxScore;
    };

    FormFiller.prototype.calculateSimilarity = function(str1, str2) {
        if (!str1 || !str2) return 0;

        var s1 = str1.toLowerCase();
        var s2 = str2.toLowerCase();

        if (s1 === s2) return 1.0;

        if (s1.indexOf(s2) !== -1 || s2.indexOf(s1) !== -1) {
            return Math.min(s1.length, s2.length) / Math.max(s1.length, s2.length);
        }

        var len1 = s1.length;
        var len2 = s2.length;
        var maxLen = Math.max(len1, len2);

        if (maxLen === 0) return 1.0;

        var matrix = [];

        for (var i = 0; i <= len1; i++) {
            matrix[i] = [i];
        }

        for (var j = 0; j <= len2; j++) {
            matrix[0][j] = j;
        }

        for (var ii = 1; ii <= len1; ii++) {
            for (var jj = 1; jj <= len2; jj++) {
                var cost = s1[ii - 1] === s2[jj - 1] ? 0 : 1;
                matrix[ii][jj] = Math.min(
                    matrix[ii - 1][jj] + 1,
                    matrix[ii][jj - 1] + 1,
                    matrix[ii - 1][jj - 1] + cost
                );
            }
        }

        var distance = matrix[len1][len2];
        return 1 - distance / maxLen;
    };

    FormFiller.prototype.highlightElement = function(element) {
        var originalStyle = element.style.outline || '';
        element.style.outline = '3px solid #2563eb';
        element.style.outlineOffset = '2px';

        this.highlightedElements.push({
            element: element,
            originalStyle: originalStyle
        });
    };

    FormFiller.prototype.clearHighlights = function() {
        for (var i = 0; i < this.highlightedElements.length; i++) {
            var item = this.highlightedElements[i];
            item.element.style.outline = item.originalStyle;
            item.element.style.outlineOffset = '';
        }
        this.highlightedElements = [];
    };

    return FormFiller;
})();

window.formFiller = new FormFiller();

if (typeof chrome !== 'undefined' && chrome.runtime && !window.__formFillerListenerAdded) {
    window.__formFillerListenerAdded = true;
    chrome.runtime.onMessage.addListener(function(message, sender, sendResponse) {
        if (message.action === 'fillForm') {
            var results = window.formFiller.fillForm(message.fields);
            sendResponse({ success: true, results: results });
            return false;
        }
    });
}
