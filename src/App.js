const { createApp, ref, reactive, onMounted, nextTick, computed } = Vue;

createApp({
    setup() {
        const STORAGE_KEY = 'lab_equipamentos';
        const META_KEY = 'lab_meta';
        const ID_KEY = 'lab_last_id';

        // ------------ Estado reativo ------------
        const equipamentos = ref([]);
        const categorias = ref([]);
        const patrimonios = ref([]);

        const editandoId = ref(null);
        const filtroCategoria = ref('');
        const filtroPatrimonio = ref('');
        const filtroStatus = ref('');
        const mostrarFormulario = ref(true);

        const sortBy = ref('id');
        const sortOrder = ref('asc');

        const form = reactive({
            id: '',
            nome: '',
            categoria: '',
            patrimonio: '',
            quantidade: 1,
            quantidadeEmprestada: 0
        });

        const nomeInput = ref(null);
        const formCard = ref(null);

        // ------------ Persistência ------------
        function salvarTudo() {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(equipamentos.value));
            localStorage.setItem(META_KEY, JSON.stringify({ categorias: categorias.value, patrimonios: patrimonios.value }));
        }

        function carregarTudo() {
            try {
                const rawEq = localStorage.getItem(STORAGE_KEY);
                equipamentos.value = rawEq ? JSON.parse(rawEq) : [];
                equipamentos.value.forEach(e => {
                    e.quantidade = Number(e.quantidade) || 1;
                    e.quantidadeEmprestada = Number(e.quantidadeEmprestada) || 0;
                });

                const rawMeta = localStorage.getItem(META_KEY);
                if (rawMeta) {
                    const meta = JSON.parse(rawMeta);
                    categorias.value = meta.categorias || ["Informática", "Medição"];
                    patrimonios.value = meta.patrimonios || ["UNEMAT - IMPERIAL", "UFMT"];
                } else {
                    categorias.value = ["Informática", "Medição"];
                    patrimonios.value = ["UNEMAT - IMPERIAL", "UFMT"];
                }

                const maxId = equipamentos.value.reduce((m, e) => Math.max(m, Number(e.id)), 0);
                localStorage.setItem(ID_KEY, String(maxId));
            } catch (err) {
                console.error("Erro ao carregar dados:", err);
                equipamentos.value = [];
                categorias.value = ["Informática", "Medição"];
                patrimonios.value = [];
            }
        }

        // ------------ ID incremental ------------
        function gerarId() {
            let lastId = parseInt(localStorage.getItem(ID_KEY) || "0", 10);
            lastId++;
            localStorage.setItem(ID_KEY, String(lastId));
            return lastId;
        }

        // ------------ CRUD ------------
        function limparForm() {
            form.id = '';
            form.nome = '';
            form.categoria = '';
            form.patrimonio = '';
            form.quantidade = 1;
            form.quantidadeEmprestada = 0;
            editandoId.value = null;
        }

        function adicionarOuSalvar() {
            if (!formValido.value) return;

            if (editandoId.value === null) {
                // Criar novo
                const novoId = gerarId();
                equipamentos.value.push({
                    id: novoId,
                    nome: form.nome.trim(),
                    categoria: form.categoria.trim(),
                    patrimonio: form.patrimonio.trim(),
                    quantidade: Number(form.quantidade) || 1,
                    quantidadeEmprestada: 0
                });
                if (!categorias.value.includes(form.categoria)) categorias.value.push(form.categoria);
                if (!patrimonios.value.includes(form.patrimonio)) patrimonios.value.push(form.patrimonio);
            } else {
                // Editar existente
                const idx = equipamentos.value.findIndex(e => e.id === editandoId.value);
                if (idx !== -1) {
                    if (form.quantidade < equipamentos.value[idx].quantidadeEmprestada) {
                        alert("Quantidade não pode ser menor que já emprestado!");
                        return;
                    }
                    equipamentos.value[idx] = {
                        ...equipamentos.value[idx],
                        nome: form.nome.trim(),
                        categoria: form.categoria.trim(),
                        patrimonio: form.patrimonio.trim(),
                        quantidade: Number(form.quantidade) || 1
                    };
                }
            }
            salvarTudo();
            limparForm();
            nextTick(() => nomeInput.value && nomeInput.value.focus());
        }

        function iniciarEdicao(item) {
            Object.assign(form, item);
            editandoId.value = item.id;
            mostrarFormulario.value = true;
            nextTick(() => {
                if (formCard.value) formCard.value.scrollIntoView({ behavior: "smooth" });
                nomeInput.value && nomeInput.value.focus();
            });
        }

        function cancelarEdicao() { limparForm(); }

        function remover(id) {
            const item = equipamentos.value.find(e => e.id === id);
            if (!item) return;
            if (!confirm(`Confirma remoção do equipamento "${item.nome}"?`)) return;
            equipamentos.value = equipamentos.value.filter(e => e.id !== id);
            salvarTudo();
            if (editandoId.value === id) limparForm();
        }

        function emprestar(item) {
            if (item.quantidadeEmprestada < item.quantidade) {
                item.quantidadeEmprestada++;
                salvarTudo();
            }
        }

        function devolver(item) {
            if (item.quantidadeEmprestada > 0) {
                item.quantidadeEmprestada--;
                salvarTudo();
            }
        }

        // ------------ Categorias/Patrimônios ------------
        function novaCategoria() {
            const cat = prompt("Digite o nome da nova categoria:");
            if (!cat || !cat.trim()) return;
            const nomeTrim = cat.trim();
            if (!categorias.value.includes(nomeTrim)) categorias.value.push(nomeTrim);
            form.categoria = nomeTrim;
            salvarTudo();
        }

        function novoPatrimonio() {
            const pat = prompt("Digite o nome do novo patrimônio:");
            if (!pat || !pat.trim()) return;
            const nomeTrim = pat.trim();
            if (!patrimonios.value.includes(nomeTrim)) patrimonios.value.push(nomeTrim);
            form.patrimonio = nomeTrim;
            salvarTudo();
        }

        function editarCategoria(catAntiga) {
            const novoNome = prompt("Corrija a categoria:", catAntiga);
            if (!novoNome || novoNome.trim() === "" || novoNome.trim() === catAntiga) return;
            const nomeTrim = novoNome.trim();
            if (categorias.value.includes(nomeTrim)) { alert("Já existe esta categoria."); return; }

            categorias.value = categorias.value.map(c => c === catAntiga ? nomeTrim : c);
            equipamentos.value.forEach(e => { if (e.categoria === catAntiga) e.categoria = nomeTrim; });
            salvarTudo();
        }

        function editarPatrimonio(patAntigo) {
            const novoNome = prompt("Corrija o patrimônio:", patAntigo);
            if (!novoNome || novoNome.trim() === "" || novoNome.trim() === patAntigo) return;
            const nomeTrim = novoNome.trim();
            if (patrimonios.value.includes(nomeTrim)) { alert("Já existe este patrimônio."); return; }

            patrimonios.value = patrimonios.value.map(p => p === patAntigo ? nomeTrim : p);
            equipamentos.value.forEach(e => { if (e.patrimonio === patAntigo) e.patrimonio = nomeTrim; });
            salvarTudo();
        }

        // ------------ Ordenação e filtros ------------
        function ordenarPor(campo) {
            if (sortBy.value === campo) sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc';
            else { sortBy.value = campo; sortOrder.value = 'asc'; }
        }

        const equipamentosOrdenados = computed(() => {
            let arr = equipamentos.value.slice();

            // Aplicar filtros
            if (filtroCategoria.value) arr = arr.filter(e => e.categoria === filtroCategoria.value);
            if (filtroPatrimonio.value) arr = arr.filter(e => e.patrimonio === filtroPatrimonio.value);
            if (filtroStatus.value) arr = arr.filter(e => statusTexto(e) === filtroStatus.value);

            // Ordenação
            arr.sort((a, b) => {
                let valA, valB;

                if (sortBy.value === "status") {
                    valA = statusTexto(a);
                    valB = statusTexto(b);
                } else {
                    valA = a[sortBy.value];
                    valB = b[sortBy.value];
                }

                const numA = Number(valA);
                const numB = Number(valB);

                // Se ambos são números válidos, ordenar numericamente
                if (!isNaN(numA) && !isNaN(numB)) {
                    return sortOrder.value === 'asc' ? numA - numB : numB - numA;
                }

                // Caso contrário, ordenar como string
                valA = String(valA).toLowerCase();
                valB = String(valB).toLowerCase();
                if (valA < valB) return sortOrder.value === 'asc' ? -1 : 1;
                if (valA > valB) return sortOrder.value === 'asc' ? 1 : -1;
                return 0;
            });

            return arr;
        });


        // ------------ Helpers ------------
        function statusTexto(item) { return item.quantidadeEmprestada >= item.quantidade ? "indisponível" : "disponível"; }
        function statusClasse(item) { return statusTexto(item) === "disponível" ? "status-disponivel" : "status-indisponivel"; }

        const formValido = computed(() =>
            form.nome.trim() && form.categoria.trim() && form.patrimonio.trim() && form.quantidade >= 1
        );

        const totalEquipamentos = computed(() => equipamentos.value.reduce((t, e) => t + (Number(e.quantidade) || 0), 0));
        const totalDisponiveis = computed(() => equipamentos.value.reduce((t, e) => t + ((Number(e.quantidade) || 0) - (Number(e.quantidadeEmprestada) || 0)), 0));
        const totalEmprestados = computed(() => equipamentos.value.reduce((t, e) => t + (Number(e.quantidadeEmprestada) || 0), 0));

        onMounted(() => carregarTudo());

        return {
            equipamentos, categorias, patrimonios,
            form, editandoId, filtroCategoria, filtroPatrimonio, filtroStatus, mostrarFormulario,
            sortBy, sortOrder, nomeInput, formCard,
            adicionarOuSalvar, iniciarEdicao, cancelarEdicao, remover, emprestar, devolver,
            novaCategoria, novoPatrimonio, editarCategoria, editarPatrimonio,
            ordenarPor, equipamentosOrdenados,
            statusTexto, statusClasse, formValido,
            totalEquipamentos, totalDisponiveis, totalEmprestados
        };
    }
}).mount("#vitorApp");
