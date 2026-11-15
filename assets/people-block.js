(function (wp) {
    if (!wp || !wp.blocks || !wp.element) {
        return;
    }

    var registerBlockType = wp.blocks.registerBlockType;
    var el = wp.element.createElement;
    var useState = wp.element.useState;
    var useEffect = wp.element.useEffect;
    var __ = wp.i18n.__;
    var blockEditor = wp.blockEditor || wp.editor || {};
    var InspectorControls = blockEditor.InspectorControls;
    var BlockControls = blockEditor.BlockControls;
    var components = wp.components || {};
    var PanelBody = components.PanelBody;
    var Placeholder = components.Placeholder;
    var Spinner = components.Spinner;
    var Button = components.Button;
    var TextControl = components.TextControl;
    var ToolbarGroup = components.ToolbarGroup;
    var ToolbarButton = components.ToolbarButton;
    var ServerSideRender = wp.serverSideRender || components.ServerSideRender;
    var apiFetch = wp.apiFetch;

    registerBlockType('person-directory/people', {
        title: __('People (Person Directory)', 'person-directory'),
        description: __('Display selected people with per-page labels.', 'person-directory'),
        icon: 'groups',
        category: 'widgets',
        keywords: [
            __('person', 'person-directory'),
            __('directory', 'person-directory'),
            __('people', 'person-directory'),
            __('team', 'person-directory'),
            __('staff', 'person-directory')
        ],
        supports: {
            html: false
        },
        attributes: {
            entries: {
                type: 'array',
                default: []
            },
            className: {
                type: 'string'
            }
        },
        edit: function (props) {
            var attributes = props.attributes;
            var setAttributes = props.setAttributes;
            var entries = attributes.entries || [];

            var statePeople = useState([]);
            var people = statePeople[0];
            var setPeople = statePeople[1];

            var stateLoading = useState(true);
            var isLoading = stateLoading[0];
            var setIsLoading = stateLoading[1];

            var stateSearch = useState('');
            var searchTerm = stateSearch[0];
            var setSearchTerm = stateSearch[1];

            var stateEditing = useState(entries.length === 0);
            var isEditing = stateEditing[0];
            var setIsEditing = stateEditing[1];

            useEffect(function () {
                var cpt = (window.PersonDirectoryBlockData && window.PersonDirectoryBlockData.cpt) || 'person';
                apiFetch({ path: '/wp/v2/' + cpt + '?per_page=100&_fields=id,title' })
                    .then(function (data) {
                        var items = (data || []).map(function (item) {
                            var title = item.title && (item.title.rendered || item.title.raw || item.title);
                            return {
                                id: item.id,
                                title: title || ('Person #' + item.id)
                            };
                        });
                        setPeople(items);
                        setIsLoading(false);
                    })
                    .catch(function (err) {
                        console.error('Error fetching people for block:', err);
                        setIsLoading(false);
                    });
            }, []);

            function addPerson(personId) {
                var exists = entries.some(function (e) { return e.id === personId; });
                if (!exists) {
                    var newEntries = entries.concat([{ id: personId, label: '' }]);
                    setAttributes({ entries: newEntries });
                }
            }

            function removePerson(index) {
                var newEntries = entries.filter(function (_, idx) { return idx !== index; });
                setAttributes({ entries: newEntries });
            }

            function updateLabel(index, label) {
                var newEntries = entries.map(function (entry, idx) {
                    if (idx === index) {
                        return { id: entry.id, label: label };
                    }
                    return entry;
                });
                setAttributes({ entries: newEntries });
            }

            function movePerson(fromIndex, toIndex) {
                if (toIndex < 0 || toIndex >= entries.length) return;
                var newEntries = entries.slice();
                var moved = newEntries.splice(fromIndex, 1)[0];
                newEntries.splice(toIndex, 0, moved);
                setAttributes({ entries: newEntries });
            }

            var selectedIds = {};
            entries.forEach(function (e) { selectedIds[e.id] = true; });

            var availablePeople = people.filter(function (p) {
                if (selectedIds[p.id]) return false;
                if (!searchTerm) return true;
                return p.title.toLowerCase().indexOf(searchTerm.toLowerCase()) !== -1;
            });

            // Inspector Controls (Sidebar)
            var inspector = null;
            if (InspectorControls) {
                inspector = el(
                    InspectorControls,
                    { key: 'inspector' },
                    el(
                        PanelBody,
                        { title: __('Selected People', 'person-directory'), initialOpen: true },
                        el(
                            'p',
                            { style: { fontSize: '13px', color: '#666' } },
                            __('Configure and reorder the people shown in this block.', 'person-directory')
                        ),
                        el(
                            Button,
                            {
                                isPrimary: isEditing,
                                isSecondary: !isEditing,
                                onClick: function () { setIsEditing(!isEditing); },
                                style: { marginBottom: '12px', width: '100%', justifyContent: 'center' }
                            },
                            isEditing ? __('Done Editing', 'person-directory') : __('Edit People Selection', 'person-directory')
                        )
                    )
                );
            }

            // Block Toolbar controls
            var toolbar = null;
            if (BlockControls && ToolbarGroup && ToolbarButton) {
                toolbar = el(
                    BlockControls,
                    { key: 'controls' },
                    el(
                        ToolbarGroup,
                        {},
                        el(ToolbarButton, {
                            icon: 'edit',
                            title: isEditing ? __('Preview Block', 'person-directory') : __('Edit Selection', 'person-directory'),
                            isActive: isEditing,
                            onClick: function () { setIsEditing(!isEditing); }
                        })
                    )
                );
            }

            if (isLoading) {
                return [
                    inspector,
                    toolbar,
                    el(
                        Placeholder,
                        {
                            key: 'loading',
                            icon: 'groups',
                            label: __('People (Person Directory)', 'person-directory')
                        },
                        el(Spinner, {})
                    )
                ];
            }

            // Edit selection view
            var editorUI = el(
                'div',
                {
                    key: 'editor-ui',
                    style: {
                        padding: '16px',
                        background: '#fff',
                        border: '1px solid #ddd',
                        borderRadius: '4px',
                        margin: '10px 0'
                    }
                },
                el(
                    'div',
                    { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' } },
                    el('h3', { style: { margin: 0, fontSize: '16px' } }, __('People Selection & Ordering', 'person-directory')),
                    entries.length > 0
                        ? el(
                              Button,
                              {
                                  isPrimary: true,
                                  isSmall: true,
                                  onClick: function () { setIsEditing(false); }
                              },
                              __('Preview', 'person-directory')
                          )
                        : null
                ),
                // Selected list
                el('h4', { style: { margin: '12px 0 6px 0', fontSize: '14px' } }, __('Selected People', 'person-directory') + ' (' + entries.length + ')'),
                entries.length === 0
                    ? el('p', { style: { color: '#777', fontStyle: 'italic', margin: '8px 0' } }, __('No people selected. Choose people from the list below.', 'person-directory'))
                    : el(
                          'div',
                          { style: { display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' } },
                          entries.map(function (entry, index) {
                              var found = null;
                              for (var i = 0; i < people.length; i++) {
                                  if (people[i].id === entry.id) {
                                      found = people[i];
                                      break;
                                  }
                              }
                              var personTitle = found ? found.title : ('Person #' + entry.id);

                              return el(
                                  'div',
                                  {
                                      key: entry.id,
                                      style: {
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: '8px',
                                          padding: '8px 12px',
                                          background: '#f9f9f9',
                                          border: '1px solid #e2e4e7',
                                          borderRadius: '4px'
                                      }
                                  },
                                  el(
                                      'span',
                                      { style: { fontWeight: '600', minWidth: '140px', flex: '1 1 auto' } },
                                      personTitle
                                  ),
                                  el(TextControl, {
                                      value: entry.label || '',
                                      placeholder: __('Role / Position (optional)', 'person-directory'),
                                      onChange: function (val) { updateLabel(index, val); },
                                      style: { marginBottom: 0, minWidth: '180px' }
                                  }),
                                  el(
                                      'div',
                                      { style: { display: 'flex', gap: '4px' } },
                                      el(Button, {
                                          icon: 'arrow-up',
                                          isSmall: true,
                                          disabled: index === 0,
                                          title: __('Move Up', 'person-directory'),
                                          onClick: function () { movePerson(index, index - 1); }
                                      }),
                                      el(Button, {
                                          icon: 'arrow-down',
                                          isSmall: true,
                                          disabled: index === entries.length - 1,
                                          title: __('Move Down', 'person-directory'),
                                          onClick: function () { movePerson(index, index + 1); }
                                      }),
                                      el(Button, {
                                          icon: 'trash',
                                          isDestructive: true,
                                          isSmall: true,
                                          title: __('Remove', 'person-directory'),
                                          onClick: function () { removePerson(index); }
                                      })
                                  )
                              );
                          })
                      ),
                // Available list
                el('h4', { style: { margin: '16px 0 6px 0', fontSize: '14px' } }, __('Add People to Block', 'person-directory')),
                el(TextControl, {
                    value: searchTerm,
                    placeholder: __('Search people by name...', 'person-directory'),
                    onChange: function (val) { setSearchTerm(val); }
                }),
                availablePeople.length === 0
                    ? el(
                          'p',
                          { style: { color: '#777', fontStyle: 'italic' } },
                          people.length === 0
                              ? __('No persons found in directory.', 'person-directory')
                              : __('All available people are already selected or no matches found.', 'person-directory')
                      )
                    : el(
                          'div',
                          {
                              style: {
                                  display: 'flex',
                                  flexWrap: 'wrap',
                                  gap: '8px',
                                  maxHeight: '180px',
                                  overflowY: 'auto',
                                  padding: '8px',
                                  border: '1px solid #eee',
                                  borderRadius: '4px',
                                  background: '#fafafa'
                              }
                          },
                          availablePeople.map(function (person) {
                              return el(
                                  Button,
                                  {
                                      key: person.id,
                                      isSecondary: true,
                                      isSmall: true,
                                      icon: 'plus',
                                      onClick: function () { addPerson(person.id); }
                                  },
                                  person.title
                              );
                          })
                      )
            );

            // Preview view with ServerSideRender
            if (!isEditing && entries.length > 0) {
                if (ServerSideRender) {
                    return [
                        inspector,
                        toolbar,
                        el(
                            'div',
                            { key: 'preview-wrapper', style: { position: 'relative' } },
                            el(ServerSideRender, {
                                block: 'person-directory/people',
                                attributes: attributes
                            })
                        )
                    ];
                }
            }

            return [inspector, toolbar, editorUI];
        },
        save: function () {
            return null;
        }
    });
})(window.wp);
